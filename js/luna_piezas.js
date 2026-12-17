// SELENE · maquinaria y conductos blindados (dic. 2026), a partir de las referencias de Dear:
//   · blindaje: casco claro gastado a placas, juntas oscuras dentadas, abrazaderas con franjas, escotillas y tornillería a línea
//   · industria: plumas atirantadas con disco en la punta, tambor-turbina con cabina, máquinas plegadas sobre patas
// Todo son piezas fundidas por material (Kit de luna.js). El dibujo del blindaje se pinta una vez en un lienzo: con mipmaps no parpadea a lo lejos.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ── Lienzos: color y relieve a la vez ──
function lienzo(w, h, paint) {
  const c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = w; c.height = b.height = h;
  const C = c.getContext('2d'), B = b.getContext('2d'); B.fillStyle = '#b0b0b0'; B.fillRect(0, 0, w, h); paint(C, B, w, h);
  const t = [c, b].map((q, i) => { const x = new THREE.CanvasTexture(q); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (!i) x.colorSpace = THREE.SRGBColorSpace; return x; });
  return { map: t[0], bump: t[1] };
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function blindaje() {                                             // 2048 × 1024 = una tesela de 2:1 (a lo largo × alrededor)
  return lienzo(2048, 1024, (C, B, W, H) => {
    const r = rnd(2187), R = (a, b) => a + (b - a) * r(), g = (v) => `rgb(${v},${v + 1},${v + 4})`;
    C.fillStyle = g(206); C.fillRect(0, 0, W, H);
    // placas: tres tramos a lo largo, cada uno con costuras propias
    const cuts = [0, 860, 1400, 2048], cells = [];
    for (let k = 0; k < 3; k++) { let y = [40, 150, 0][k]; const y0 = y; while (y < y0 + H - 60) { const h = Math.min(R(430, 640), y0 + H - y), hh = y0 + H - y - h < 260 ? y0 + H - y : h; cells.push([cuts[k], y, cuts[k + 1] - cuts[k], hh]); y += hh; } }
    const each = (fn) => cells.forEach((q, i) => { for (const o of q[1] + q[3] > H ? [0, -H] : [0]) { C.save(); B.save(); C.translate(0, o); B.translate(0, o); fn(q, i); C.restore(); B.restore(); } });
    const sd = cells.map((q, i) => 900 + i * 77);
    each(([x, y, w, h], i) => { const q = rnd(sd[i]); C.fillStyle = g(186 + q() * 40 | 0); C.fillRect(x, y, w, h); B.fillStyle = `rgb(${[168, 184, 200][q() * 3 | 0]},0,0)`.replace(/(\d+),0,0/, '$1,$1,$1'); B.fillRect(x, y, w, h);
      // sombra de borde, como tinta aguada
      for (const [gx0, gy0, gx1, gy1, a, b, ww, hh] of [[x, 0, x + 60, 0, x, y, 60, h], [x + w, 0, x + w - 60, 0, x + w - 60, y, 60, h], [0, y, 0, y + 46, x, y, w, 46], [0, y + h, 0, y + h - 46, x, y + h - 46, w, 46]]) { const G = C.createLinearGradient(gx0, gy0, gx1, gy1); G.addColorStop(0, 'rgba(30,34,42,0.24)'); G.addColorStop(1, 'rgba(30,34,42,0)'); C.fillStyle = G; C.fillRect(a, b, ww, hh); } });
    // desgaste: manchas, chorretones y pintura levantada en motas
    for (let k = 0; k < 260; k++) { const x = R(0, W), y = R(0, H), s = R(20, 130), G = C.createRadialGradient(x, y, 0, x, y, s); G.addColorStop(0, `rgba(60,64,72,${R(0.02, 0.1).toFixed(3)})`); G.addColorStop(1, 'rgba(60,64,72,0)'); C.fillStyle = G; C.fillRect(x - s, y - s, s * 2, s * 2); }
    for (let k = 0; k < 13; k++) { const x = R(0, W), y = R(0, H), w = R(60, 240), h = R(40, 130), v = R(95, 150) | 0; for (let q = 0; q < 900; q++) { const a = (r() + r() + r()) / 3, b = (r() + r() + r()) / 3, s = R(1, 9); C.fillStyle = `rgba(${v},${v + 2},${v + 8},${R(0.15, 0.6).toFixed(2)})`; C.fillRect(x + a * w, y + b * h, s * R(1, 3), s); } }
    const line = (w, v = 34) => { C.strokeStyle = g(v); C.lineWidth = w; B.strokeStyle = '#4a4a4a'; B.lineWidth = w; }, both = (fn) => { fn(C); fn(B); };
    each(([x, y, w, h], i) => {
      const q = rnd(sd[i] + 5), Q = (a, b) => a + (b - a) * q(), m = 34;
      line(7, 46); both((c) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.42, y); c.lineTo(x + w * 0.42 + 26, y + 22); c.lineTo(x + w * 0.7, y + 22); c.lineTo(x + w * 0.7 + 20, y); c.lineTo(x + w, y); c.stroke(); });      // costura escalonada
      const put = []; const free = (a, b, ww, hh) => a > x + m + 40 && b > y + m && a + ww < x + w - m - 40 && b + hh < y + h - m && put.every((p) => a > p[0] + p[2] + 14 || a + ww < p[0] - 14 || b > p[1] + p[3] + 14 || b + hh < p[1] - 14);
      const spot = (ww, hh, fn) => { for (let t = 0; t < 14; t++) { const a = Q(x, x + w), b = Q(y, y + h); if (free(a, b, ww, hh)) { put.push([a, b, ww, hh]); fn(a, b); return; } } };
      // escotilla con muesca
      for (let k = 0; k < 2; k++) { const ww = Q(130, 230), hh = Q(100, 170); spot(ww, hh, (a, b) => { C.fillStyle = `rgba(255,255,255,${Q(0, 0.16).toFixed(2)})`; C.fillRect(a, b, ww, hh); line(7); both((c) => { rr(c, a, b, ww, hh, 14); c.stroke(); }); line(5); both((c) => { c.beginPath(); c.moveTo(a + ww * 0.36, b); c.lineTo(a + ww * 0.36, b + 18); c.lineTo(a + ww * 0.62, b + 18); c.lineTo(a + ww * 0.62, b); c.stroke(); }); }); }
      // rejilla hundida
      if (q() > 0.35) spot(58, 120, (a, b) => { C.save(); C.shadowColor = 'rgba(10,12,16,0.8)'; C.shadowBlur = 16; C.fillStyle = g(92); rr(C, a, b, 58, 120, 26); C.fill(); C.restore(); both((c) => { c.fillStyle = c === C ? g(24) : '#2c2c2c'; rr(c, a + 12, b + 12, 34, 96, 16); c.fill(); }); both((c) => { c.fillStyle = c === C ? g(126) : '#7a7a7a'; for (let k = 0; k < 6; k++) c.fillRect(a + 15, b + 24 + k * 13, 28, 5); }); });
      // tornillos, ranuras y pastillas
      for (let k = 0; k < 5; k++) spot(26, 26, (a, b) => both((c) => { c.strokeStyle = c === C ? g(30) : '#484848'; c.lineWidth = 5; c.beginPath(); c.arc(a + 13, b + 13, 10, 0, TAU); c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(a + 13, b + 13, 3.5, 0, TAU); c.fill(); }));
      for (let k = 0; k < 3; k++) spot(50, 26, (a, b) => both((c) => { c.fillStyle = c === C ? g(150) : '#8a8a8a'; c.strokeStyle = c === C ? g(44) : '#505050'; c.lineWidth = 4; rr(c, a, b, 44, 22, 5); c.fill(); c.stroke(); }));
      // trazas en L
      for (let k = 0; k < 2; k++) spot(150, 80, (a, b) => { line(4, 52); both((c) => { c.beginPath(); c.moveTo(a, b); c.lineTo(a + 60, b); c.lineTo(a + 78, b + 20); c.lineTo(a + 78, b + 76); c.moveTo(a + 12, b + 12); c.lineTo(a + 52, b + 12); c.lineTo(a + 64, b + 26); c.lineTo(a + 64, b + 76); c.stroke(); }); });
      // rótulo de estarcido
      if (i % 2 === 0) spot(230, 62, (a, b) => { C.fillStyle = 'rgba(38,42,50,0.86)'; C.font = '900 64px "Arial Black", Arial, sans-serif'; C.textBaseline = 'top'; C.fillText(['SL·07', 'MB·12', 'SL·31', 'K·204'][(i / 2 | 0) % 4], a, b); C.globalCompositeOperation = 'source-atop'; C.fillStyle = g(204); for (let k = 0; k < 4; k++) C.fillRect(a + 26 + k * 52, b, 4, 64); for (let k = 0; k < 120; k++) C.fillRect(a + Q(0, 230), b + Q(0, 62), Q(1, 5), Q(1, 4)); C.globalCompositeOperation = 'source-over'; });
    });
  });
}
function abrazadera() {                                           // 1024 × 256: chapa gris media, franjas de aviso, tornillos
  return lienzo(1024, 256, (C, B, W, H) => {
    const r = rnd(51), R = (a, b) => a + (b - a) * r(); C.fillStyle = '#7e848d'; C.fillRect(0, 0, W, H);
    for (let k = 0; k < 8; k++) { const x = k * 128, hz = k % 3 === 1; C.fillStyle = hz ? '#2b2e34' : `rgb(${[120, 132, 108, 140][k % 4]},${[126, 138, 114, 146][k % 4]},${[136, 148, 124, 156][k % 4]})`; C.fillRect(x, 0, 128, H);
      if (hz) { C.save(); C.beginPath(); C.rect(x, 0, 128, H); C.clip(); C.fillStyle = '#c9ccd0'; for (let q = -3; q < 5; q++) { C.beginPath(); C.moveTo(x - 10, q * 84); C.lineTo(x + 138, q * 84 + 96); C.lineTo(x + 138, q * 84 + 136); C.lineTo(x - 10, q * 84 + 40); C.fill(); } C.restore(); }
      for (const c of [C, B]) { c.strokeStyle = c === C ? '#16181c' : '#3c3c3c'; c.lineWidth = 8; c.strokeRect(x, 4, 128, H - 8); c.lineWidth = 5; if (!hz) { rr(c, x + 30, 64 + (k % 2) * 40, 68, 70, 8); c.stroke(); } c.fillStyle = c === C ? '#1c1f24' : '#444'; for (const y of [24, H - 24]) { c.beginPath(); c.arc(x + 24, y, 8, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 104, y, 8, 0, TAU); c.fill(); } } }
    for (let k = 0; k < 2200; k++) { C.fillStyle = `rgba(${r() > 0.5 ? '200,205,212' : '40,44,50'},${R(0.08, 0.4).toFixed(2)})`; C.fillRect(R(0, W), R(0, H), R(1, 12), R(1, 4)); }
  });
}
export function lunaSkins() { return { armor: blindaje(), collar: abrazadera() }; }

// ── Geometría ──
const meshOf = (pos, nor, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };

// Cuerpo facetado entre secciones poligonales (todas con los mismos puntos, en sentido antihorario visto desde +z)
export function loft(secs, tile = 46, caps = true) {
  const pos = [], nor = [], uv = [], idx = [], a = V(0, 0, 0), b = V(0, 0, 0), n = V(0, 0, 0);
  const tri = (p, q, r) => { n.copy(a.subVectors(q, p)).cross(b.subVectors(r, p)); if (n.lengthSq() < 1e-8) return; n.normalize(); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); for (const v of [p, q, r]) { idx.push(pos.length / 3); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); const s = ax > ay && ax > az ? [v.z, v.y] : ay > az ? [v.z, v.x] : [v.x, v.y]; uv.push(s[0] / tile + 0.13, s[1] / (tile * 0.5) + 0.21); } };
  for (let k = 0; k < secs.length - 1; k++) { const A = secs[k], Z = secs[k + 1], m = A.length; for (let i = 0; i < m; i++) { const j = (i + 1) % m; tri(A[i], A[j], Z[j]); tri(A[i], Z[j], Z[i]); } }
  if (caps) { const f = secs[0], l = secs[secs.length - 1]; for (let i = 1; i < f.length - 1; i++) { tri(f[0], f[i + 1], f[i]); tri(l[0], l[i], l[i + 1]); } }
  return meshOf(pos, nor, uv, idx);
}
const oct = (z, w, y0, y1, c = 0.3) => { const h = y1 - y0, cx = w * c, cy = h * c; return [[w - cx, y0], [w, y0 + cy], [w, y1 - cy], [w - cx, y1], [cx - w, y1], [-w, y1 - cy], [-w, y0 + cy], [cx - w, y0]].map(([x, y]) => V(x, y, z)); };
// Viga de sección rectangular que se afila entre dos puntos
export function beam(p, q, w0, h0, w1, h1, tile = 46) {
  const d = q.clone().sub(p).normalize(), s = Math.abs(d.y) > 0.94 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x);
  const sec = (c, w, h) => [[-1, -0.6], [-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6]].map(([a, b]) => c.clone().addScaledVector(x, a * w / 2).addScaledVector(y, b * h / 2));
  return loft([sec(p, w0, h0), sec(q, w1, h1)], tile);
}

// Tubo blindado por una curva: placas con canto, juntas dentadas, abrazaderas y faldón lateral
export function tubo(K, pts, R, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = curve.getLength(), n = Math.max(8, Math.ceil(L / Math.min(5, R * 0.45))), P = curve.getSpacedPoints(n), N = [], T = [];
  curve.arcLengthDivisions = Math.max(200, n * 2); curve.updateArcLengths();
  for (let i = 0; i <= n; i++) T.push(curve.getTangentAt(i / n));
  { const s = o.ref ? o.ref.clone() : V(0, 1, 0); if (Math.abs(s.dot(T[0])) > 0.95) s.set(1, 0, 0); let u = s.addScaledVector(T[0], -s.dot(T[0])).normalize(); N.push(u); for (let i = 1; i <= n; i++) { u = u.clone().addScaledVector(T[i], -u.dot(T[i])).normalize(); N.push(u); } }
  const radial = o.radial || 28, tile = o.tile || 40, rep = Math.max(1, Math.round(TAU * R / (tile * 0.5))), c = V(0, 0, 0), t = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0);
  const at = (s) => { const f = Math.min(n - 1e-4, Math.max(0, s / L * n)), i = Math.floor(f), q = f - i; c.lerpVectors(P[i], P[i + 1], q); t.lerpVectors(T[i], T[i + 1], q).normalize(); u.lerpVectors(N[i], N[i + 1], q); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); };
  // prof: [[s, radio], ...]; a0..a1: sector (todo el contorno si falta)
  const shell = (role, prof, a0 = 0, a1 = TAU, uvf = null, q0 = 1) => {
    const pos = [], nor = [], uv = [], idx = [], full = a1 - a0 > 6.28, m = full ? Math.round(radial * q0) : Math.max(3, Math.round(radial * (a1 - a0) / TAU)), st = [];
    for (let k = 0; k < prof.length; k++) { st.push([prof[k][0], prof[k][1], k]); if (k < prof.length - 1) { const [s0, r0] = prof[k], [s1, r1] = prof[k + 1], q = Math.floor((s1 - s0) / (o.step || Math.min(5, R * 0.45)) * q0); for (let z = 1; z <= q; z++) st.push([s0 + (s1 - s0) * z / (q + 1), r0 + (r1 - r0) * z / (q + 1), k]); } }
    const ring = (s, r, sl) => { at(s); const b = pos.length / 3; for (let j = 0; j <= m; j++) { const a = a0 + (a1 - a0) * j / m, x = Math.cos(a), y = Math.sin(a), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y, il = 1 / Math.hypot(1, sl); pos.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); nor.push((nx - t.x * sl) * il, (ny - t.y * sl) * il, (nz - t.z * sl) * il); if (uvf) uv.push(...uvf(s, a)); else uv.push((s + (o.off || 0)) / tile, a / TAU * rep); } return b; };
    for (let k = 0; k < st.length - 1; k++) { const [s0, r0] = st[k], [s1, r1] = st[k + 1], sl = Math.max(-6, Math.min(6, (r1 - r0) / Math.max(0.02, s1 - s0))), A = ring(s0, r0, sl), B = ring(s1 + (s1 === s0 ? 0.02 : 0), r1, sl); for (let j = 0; j < m; j++) idx.push(A + j, A + j + 1, B + j, A + j + 1, B + j + 1, B + j); }
    if (!full) for (const [a, sg] of [[a0, -1], [a1, 1]]) for (let k = 0; k < st.length - 1; k++) { const [s0, r0] = st[k], [s1, r1] = st[k + 1], b = pos.length / 3; for (const [s, r] of [[s0, r0], [s0, R * 0.98], [s1, r1], [s1, R * 0.98]]) { at(s); const x = Math.cos(a), y = Math.sin(a); pos.push(c.x + (u.x * x + w.x * y) * r, c.y + (u.y * x + w.y * y) * r, c.z + (u.z * x + w.z * y) * r); nor.push((-u.x * y + w.x * x) * sg, (-u.y * y + w.y * x) * sg, (-u.z * y + w.z * x) * sg); uv.push(s / tile, r / tile); } if (sg > 0) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    return K.add(role, meshOf(pos, nor, uv, idx));
  };
  const block = (role, s, a, r, dl, dw, dh) => { at(s); const x = Math.cos(a), y = Math.sin(a), e = u.clone().multiplyScalar(x).addScaledVector(w, y), f = V(0, 0, 0).crossVectors(t, e), p = c.clone().addScaledVector(e, r), g = new THREE.BoxGeometry(dl, dw, dh); g.applyMatrix4(new THREE.Matrix4().makeBasis(t, f, e).setPosition(p)); return K.add(role, g); };
  const plate = o.plate || R * 2.6, j = o.joint || Math.max(0.9, R * 0.15), cnt = Math.max(1, Math.round(L / plate)), pl = L / cnt, be = R * 0.035, bl = Math.min(R * 0.06, 0.6);
  shell('metal', [[0, R * 0.9], [L, R * 0.9]], 0, TAU, null, 0.5);                 // alma oscura: solo asoma en las juntas
  for (const [s0, q] of [[0, -1], [L, 1]]) { at(s0); const m = new THREE.Matrix4().makeBasis(u, w, t).setPosition(c); for (const [r, h, role] of [[0.93, 0.03, 'steelT'], [0.6, 0.08, 'collar'], [0.3, 0.13, 'metal']]) { const g = new THREE.CylinderGeometry(R * r, R * r, R * h * 2, Math.min(24, radial), 1); g.rotateX(Math.PI / 2); g.applyMatrix4(m); K.add(role, g); } }   // tapas
  for (let k = 0; k < cnt; k++) {
    const a = k * pl + j / 2, b = (k + 1) * pl - j / 2;
    shell('armor', [[a, R * 0.9], [a + 0.02, R - be], [a + bl, R], [b - bl, R], [b - 0.02, R - be], [b, R * 0.9]]);
    if (o.belt !== false) { const a0 = (o.beltA ?? Math.PI) - 0.62, m1 = a + (b - a) * (0.2 + 0.15 * ((k * 7) % 3)); const e = R * 1.045; for (const [s0, s1] of [[a + j * 0.3, m1 - j * 0.16], [m1 + j * 0.16, b - j * 0.3]]) if (s1 - s0 > R * 0.2) shell('armor', [[s0, R * 0.98], [s0 + 0.02, e - be], [s0 + bl, e], [s1 - bl, e], [s1 - 0.02, e - be], [s1, R * 0.98]], a0, a0 + 1.24, (s, q) => [(s + 9) / (tile * 0.7), q * 0.31]); }
    if (o.win) { const A = o.win, m = (a + b) / 2; if (k % 3 !== 1) { for (let q = 0; q < 4; q++) block('glowA', m + (q - 1.5) * pl * 0.17, A, R * 1.02, pl * 0.145, R * 0.44, 0.9); block('glowW', m, A * 0.62, R * 1.005, pl * 0.3, 0.5, 0.4); } else block('glowW', m, A * 0.8, R * 1.005, pl * 0.62, 0.7, 0.4); }
    if (k) { const nt = Math.max(10, Math.min(o.teeth || 30, Math.round(TAU * R / 1.7))); if (o.teeth !== 0) for (let q = 0; q < nt; q++) block('steelT', k * pl, (q + 0.5) / nt * TAU, R * 0.94, j * (q % 3 ? 0.74 : 1.25), TAU * R / nt * 0.5, R * 0.1); }
    if (k && k % (o.collar || 2) === 0) { const W = R * 0.21, ro = R * 1.11, uvc = (s, q) => [q / TAU * Math.max(1, Math.round(R / 5)), (s - k * pl) / (W * 2) + 0.5]; shell('collar', [[k * pl - W, R * 0.97], [k * pl - W + 0.03, ro - R * 0.03], [k * pl - W * 0.82, ro], [k * pl + W * 0.82, ro], [k * pl + W - 0.03, ro - R * 0.03], [k * pl + W, R * 0.97]], 0, TAU, uvc);
      for (const q of [0.5, 2.6, 4.4]) { block('steelT', k * pl, q, R * 1.15, W * 2.5, R * 0.42, R * 0.14); block('glowW', k * pl, q + 0.34, R * 1.125, W * 0.9, R * 0.05, R * 0.04); } }
  }
  return { L, at: (s) => { at(s); return { p: c.clone(), t: t.clone(), u: u.clone(), w: w.clone() }; } };
}

const cable = (K, a, b, sag, r = 0.35, role = 'cable') => { let p = a; for (let k = 1; k <= 7; k++) { const t = k / 7, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * sag; K.rod(role, p, q, r, 5); p = q; } };
// Celosía de sección cuadrada entre dos puntos
function truss(K, a, b, w0, w1, n, r = 0.5, role = 'frame') {
  const d = b.clone().sub(a).normalize(), s = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), P = (k, i, j) => { const t = k / n, w = (w0 + (w1 - w0) * t) / 2; return a.clone().lerp(b, t).addScaledVector(x, i * w).addScaledVector(y, j * w); };
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; C.forEach(([i, j]) => K.rod(role, P(0, i, j), P(n, i, j), r, 4));
  for (let k = 0; k < n; k++) C.forEach(([i, j], q) => { const [e, f] = C[(q + 1) % 4]; K.rod(role, P(k + (k % 2), i, j), P(k + 1 - (k % 2), e, f), r * 0.55, 3); });
}
const slab = (K, w, t, l, m, glow = true) => { const g = new THREE.BoxGeometry(w, t, l); g.deleteAttribute('uv'); const e = loft([[[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]].map(([x, y]) => V(x, y, -l / 2)), [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]].map(([x, y]) => V(x, y, l / 2))], 40); g.dispose(); e.applyMatrix4(m); K.add('armor', e); const q = (x, y, z) => V(x, y, z).applyMatrix4(m); for (const x of [-w * 0.5, w * 0.5]) K.rod('steel', q(x, t * 0.5, -l / 2), q(x, t * 0.5, l / 2), t * 0.4, 4); for (const z of [-0.5, 0, 0.5]) K.rod('steel', q(-w / 2, t * 0.5, z * l), q(w / 2, t * 0.5, z * l), t * 0.3, 4); if (glow) K.rod('glowW', q(-w / 2, t * 0.7, l / 2), q(w / 2, t * 0.7, l / 2), t * 0.28, 4); };

// Coloca lo que construye fn (en coordenadas propias) en su sitio, con escala uniforme
export function en(K, pos, ry, s, fn) {
  const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s)), n0 = {}, lists = ['lamps', 'cold', 'warm', 'stamps', 'flood'], l0 = lists.map((k) => K[k].length); for (const k in K.L) n0[k] = K.L[k].length;
  fn(); for (const k in K.L) for (let i = n0[k] || 0; i < K.L[k].length; i++) K.L[k][i].applyMatrix4(m);
  const p = V(0, 0, 0); K.lamps.slice(l0[0]).forEach((q) => { p.set(q[0], q[1], q[2]).applyMatrix4(m); q[0] = p.x; q[1] = p.y; q[2] = p.z; });
  for (const i of [1, 2]) K[lists[i]].slice(l0[i]).forEach((q) => { p.set(q[0], 0, q[1]).applyMatrix4(m); q[0] = p.x; q[1] = p.z; q[2] *= s; });
  K.stamps.slice(l0[3]).forEach((q) => { p.set(q[0], q[3], q[1]).applyMatrix4(m); q[0] = p.x; q[1] = p.z; q[2] *= s; q[3] = p.y; }); K.flood.slice(l0[4]).forEach((q) => { p.set(q[0], q[1], q[2]).applyMatrix4(m); q[0] = p.x; q[1] = p.y; q[2] = p.z; q[3] *= s; });
  return m;
}

// Caminante: casco plegado sobre cuatro patas, placas abatidas en el lomo y brazo perforador
export function caminante(K, fy = () => 0) {
  K.add('armor', loft([oct(-32, 8, 41, 53), oct(-24, 12, 37, 59), oct(2, 15, 36, 61), oct(18, 13, 36, 57), oct(31, 6.5, 40, 50)]));
  K.add('armorD', loft([oct(-27, 9.5, 31, 40), oct(22, 9.5, 31, 40)]));
  for (const x of [-1, 1]) { K.add('armor', loft([oct(-18, 3, 42, 52).map((v) => v.setX(v.x + x * 16.5)), oct(14, 3, 41, 54).map((v) => v.setX(v.x + x * 17))])); K.rod('glowW', V(x * 18.6, 43, -14), V(x * 19.2, 43, 10), 0.28, 4); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const hip = V(x * 14, 45, z * 17), kn = V(x * 33, 60, z * 27), ft = V(x * 42, 2.5 + fy(x * 42, z * 36), z * 36);
    K.cyl('collar', 5, 5, 8, hip.x, hip.y - 4, hip.z, 16); K.add('armor', beam(hip, kn, 8, 10, 5.5, 7)); K.add('armorD', beam(kn.clone().add(V(0, 4, 0)), kn.clone().lerp(ft, 0.62), 7, 9.5, 5, 6)); K.add('steel', beam(kn.clone().lerp(ft, 0.55), ft, 3.6, 4.2, 2.6, 2.8));
    K.cyl('steel', 3.4, 2.6, 9, kn.x, kn.y - 4.5, kn.z, 14); K.cyl('collar', 6.5, 4.5, 3, ft.x, ft.y - 3, ft.z, 14); K.rod('frame', V(x * 13, 37, z * 14), kn.clone().lerp(ft, 0.5), 0.9, 7); K.rod('steel', V(x * 13, 37, z * 14), V(x * 13, 37, z * 14).lerp(kn.clone().lerp(ft, 0.5), 0.55), 1.5, 8); cable(K, hip.clone().add(V(0, 5, 0)), kn.clone().add(V(0, -2, 2)), 5, 0.45);
  }
  const M = (x, y, z, rx, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1));
  slab(K, 15, 1.4, 34, M(-8.5, 73, -25, 0.55, 0.06)); slab(K, 13, 1.4, 30, M(8, 71, -23, 0.5, -0.08)); slab(K, 22, 1.2, 15, M(0, 63.5, 10, -0.16));
  for (const x of [-9, 9]) { K.rod('frame', V(x, 58, -14), V(x, 72, -24), 0.7, 5); K.rod('frame', V(x, 58, -24), V(x, 80, -34), 0.6, 5); }
  K.cyl('armor', 6, 6, 9, 0, 60, -4, 20); K.cyl('steel', 6.6, 5, 2.4, 0, 69, -4, 20); truss(K, V(0, 71, -4), V(0, 98, -4), 4, 1.6, 7, 0.32); K.rod('frame', V(0, 98, -4), V(0, 112, -4), 0.25, 4); K.lamp(0, 99, -4, 0.5);
  K.add('armor', loft([oct(30, 5.5, 42, 51), oct(40, 4.5, 43, 50), oct(44, 3, 44, 48)])); K.box('glowA', 9.6, 1.5, 5, 0, 48, 36); K.lamp(0, 47, 46, 0.5); K.lamp(-12, 40, 28, 0.35); K.lamp(12, 40, 28, 0.35);
  // brazo
  const a = V(0, 53, 20), b = V(0, 74, 56), c = V(0, 22, 76); for (const x of [-5, 5]) { K.add('armor', beam(a.clone().setX(x), b.clone().setX(x * 0.7), 3, 7, 2.4, 5)); K.rod('steel', V(x * 1.4, 42, 28), V(x, 66, 44), 1.2, 8); } K.cyl('collar', 3.4, 3.4, 8, 0, 70, 56, 14); K.add('armor', beam(b, c, 6, 7, 3.6, 4)); truss(K, c.clone().add(V(0, 8, 0)), V(0, 2, 80), 4, 3, 4, 0.4);
  K.cyl('steel', 1.2, 4.6, 12, 0, 3, 79.5, 14); K.cyl('collar', 4.8, 4.8, 2.6, 0, 15, 78.6, 14); cable(K, V(3, 58, 18), V(3, 66, 62), 10, 0.6); cable(K, V(-3, 58, 18), V(-2, 40, 72), 12, 0.6); K.lamp(0, 18, 82, 0.6, true); K.warm.push([0, 80, 40, 1.5]);
  K.stamp(0, 0, 14, 62); K.stamp(0, -24, 11, 76); K.stamp(0, 16, 12, 60); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.stamp(x * 34, z * 28, 4, 60); K.stamp(0, 60, 4, 70); K.flood.push([30, 20, 70, 110, 1.1]);
}

// Grúa de disco: tambor-turbina horizontal con cabina, pluma atirantada hacia +x y disco en la punta
export function grua(K, Lb = 92, H = 26) {
  K.add('conc', loft([oct(-9, 12, -8, 2), oct(9, 12, -8, 2)])); K.cyl('armorD', 7, 5.5, H, 0, 1, 0, 20); K.cyl('collar', 7.4, 7.4, 3, 0, H * 0.55, 0, 20); const y = H + 9;
  const dr = (role, r0, r1, z0, z1, seg = 30, open = false) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1, open); g.rotateX(Math.PI / 2); g.translate(0, y, (z0 + z1) / 2); return K.add(role, g); };
  dr('armor', 9.5, 9.5, -8, 6); dr('steel', 9.9, 9.9, 6, 7.5); dr('armor', 12, 11, 7.5, 15); dr('collar', 12.4, 12.4, 14, 16, 30, true); dr('metal', 10.4, 10.4, 15, 15.2); dr('steel', 3, 2, 15, 18); for (let k = 0; k < 11; k++) { const g = new THREE.BoxGeometry(2, 8, 0.5); g.rotateY(0.5); g.translate(0, 6.2, 16); g.rotateZ(k / 11 * TAU); g.translate(0, y, 0); K.add('frame', g); }
  dr('steel', 8, 8.6, -11, -8);
  K.add('armor', loft([oct(-7, 6, y + 4, y + 13), oct(8, 8, y + 5, y + 15)])); for (const z of [-3, 1.5]) K.add('armor', loft([oct(z, 0.1, 0, 1), oct(z + 1, 0.1, 0, 1)].map((s, i) => [V(-4, y + 12, z + i), V(5, y + 12, z + i), V(3, y + 33, z + i), V(-1, y + 33, z + i)])));
  // cabina
  K.add('armor', loft([oct(-6, 5, y - 8, y + 3).map((v) => v.setX(v.x + 15)), oct(4, 5.6, y - 8, y + 4).map((v) => v.setX(v.x + 15.5))])); K.box('glowA', 4, 2.2, 10.6, 19.4, y - 0.6, -1); K.box('steel', 10, 2, 12, 15, y - 9, -1);
  // pluma: tubo, dos cordones inferiores, mástil y tirantes
  const tip = V(Lb, y + 12, -1), r0 = V(6, y + 8, -1), kp = r0.clone().lerp(tip, 0.26).add(V(0, 12, 0)); K.rod('armor', r0, tip, 1.5, 10, 0.8); for (const z of [-3, 3]) { K.rod('frame', r0.clone().add(V(4, -4, z)), tip, 0.5, 5); for (let k = 1; k < 8; k++) { const t = k / 8; K.rod('frame', r0.clone().lerp(tip, t), r0.clone().add(V(4, -4, z)).lerp(tip, t + 0.05), 0.28, 4); } }
  K.rod('steel', r0.clone().lerp(tip, 0.26), kp, 0.8, 6); for (const z of [-0.7, 0.7]) { K.rod('cable', kp.clone().add(V(0, 0, z)), tip, 0.28, 4); K.rod('cable', kp.clone().add(V(0, 0, z)), r0.clone().lerp(tip, 0.62), 0.28, 4); K.rod('cable', kp.clone().add(V(0, 0, z)), V(-20, y + 12, -1), 0.34, 4); }
  K.add('armor', beam(V(-4, y + 9, -1), V(-24, y + 11, -1), 8, 6, 7, 5)); K.add('steel', loft([oct(-7, 4.5, y + 2, y + 13).map((v) => v.setX(v.x - 23)), oct(5, 4.5, y + 2, y + 13).map((v) => v.setX(v.x - 23))]));
  // disco
  for (const [R, r, d] of [[7.5, 0.7, -3], [5.2, 0.4, -2.2], [7.5, 0.4, -5]]) { const g = new THREE.TorusGeometry(R, r, 7, 30); g.rotateX(Math.PI / 2); g.translate(tip.x, tip.y + d, tip.z); K.add('metal', g); } K.cyl('collar', 2.4, 2.4, 5, tip.x, tip.y - 5.5, tip.z, 14); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; K.rod('frame', tip.clone().add(V(0, -2, 0)), tip.clone().add(V(Math.cos(a) * 7.5, -3, Math.sin(a) * 7.5)), 0.35, 4); K.rod('frame', tip.clone().add(V(Math.cos(a) * 7.5, -3, Math.sin(a) * 7.5)), tip.clone().add(V(Math.cos(a) * 7.5, -5, Math.sin(a) * 7.5)), 0.25, 4); }
  for (const a of [0.5, 2.6, 4.7]) K.box('glowW', 1.6, 0.6, 1.6, tip.x + Math.cos(a) * 6.4, tip.y - 5.2, tip.z + Math.sin(a) * 6.4); K.lamp(tip.x, tip.y - 6, tip.z, 0.8); K.lamp(19.6, y, 4, 0.3, true); K.rod('cable', tip.clone().add(V(0, -5, 0)), tip.clone().add(V(0, -24, 0)), 0.3, 4); K.box('steel', 2.4, 3, 2.4, tip.x, tip.y - 25, tip.z); K.cold.push([tip.x, tip.z, 46, 1.2]); K.stamp(0, 0, 9, y + 12); K.stamp(0, 9, 10, y + 10); K.stamp(0, 0, 4, y + 30);
}

// Rotopala: orugas, torre, pluma en celosía hacia +x con la rueda de cangilones (aparte, gira) y contrapluma
export function rotopala(K) {
  for (const [x, z] of [[-14, -15], [-14, 15], [18, 0]]) { K.add('steel', loft([oct(-5, 13, 0.2, 7).map((v) => v.add(V(x, 0, z))), oct(5, 13, 0.2, 7).map((v) => v.add(V(x, 0, z)))])); for (let k = 0; k < 6; k++) K.box('metal', 2.2, 7.6, 10.6, x - 11 + k * 4.4, 3.7, z); }
  K.add('armorD', loft([oct(-19, 16, 8, 15), oct(19, 16, 8, 15)])); K.cyl('collar', 13, 13, 4, 0, 15, 0, 28); K.add('armorD', loft([oct(-12, 15, 19, 33), oct(12, 15, 19, 33)])); K.add('armor', loft([oct(-9, 10, 33, 42), oct(9, 9, 33, 41)])); K.box('glowW', 20.4, 0.8, 18.6, 0, 37, 0); K.box('glowA', 30.2, 1.8, 8, 0, 27, 0);
  const root = V(12, 30, 0), tip = V(98, 17, 0), top = V(-4, 78, 0), back = V(-58, 38, 0);
  truss(K, root, tip, 9, 5, 13, 0.6); K.add('armor', beam(root.clone().add(V(0, 1, 0)), tip.clone().add(V(-8, 0, 0)), 4, 3, 3, 2)); for (const z of [-7, 7]) { K.add('armor', beam(V(-6, 40, z), top.clone().setZ(z * 0.3), 3.4, 4, 2, 2.4)); K.rod('steel', V(10, 40, z), top.clone().setZ(z * 0.3), 0.9, 6); } truss(K, V(-10, 34, 0), back, 9, 8, 7, 0.6); K.add('armor', loft([oct(-9, 8, 30, 47).map((v) => v.setX(v.x - 60)), oct(9, 8, 30, 47).map((v) => v.setX(v.x - 60))])); K.cyl('collar', 3, 3, 4, top.x, top.y - 2, 0, 14);
  for (const z of [-1.6, 1.6]) { K.rod('cable', top.clone().setZ(z), tip.clone().add(V(-6, 3, z)), 0.42, 4); K.rod('cable', top.clone().setZ(z), root.clone().lerp(tip, 0.5).add(V(0, 4, z)), 0.36, 4); K.rod('cable', top.clone().setZ(z), back.clone().add(V(0, 8, z)), 0.46, 4); }
  K.add('armor', loft([oct(-5, 4.5, 20, 29).map((v) => v.add(V(22, 0, 11))), oct(4, 4.5, 20, 29).map((v) => v.add(V(22, 0, 11)))])); K.box('glowA', 9.4, 2, 5, 22, 26, 10.6); K.add('armor', beam(V(-8, 26, 12), V(-36, 14, 44), 5, 4, 4, 3)); K.rod('steel', V(-36, 14, 44), V(-36, 0, 44), 1, 6);
  K.lamp(top.x, top.y + 4, 0, 0.7); K.lamp(tip.x - 10, tip.y + 6, 0, 0.8); K.lamp(22, 25, 17, 0.35, true); K.lamp(back.x - 8, 48, 0, 0.45); K.cold.push([96, 0, 60, 1.4]); K.stamp(0, 0, 14, 40); K.stamp(-60, 0, 9, 46); K.stamp(-2, 0, 3, 76); for (let x = 22; x < 98; x += 6) K.stamp(x, 0, 4, 33 - x * 0.13); K.flood.push([70, 40, 40, 110, 0.9]);
  return tip;                                                     // eje de la rueda
}
export function rueda(R = 14) {                                   // rueda de cangilones, eje en z
  const l = [], add = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); l.push(g); };
  for (const z of [-2.6, 2.6]) { const g = new THREE.TorusGeometry(R, 0.8, 6, 36); g.translate(0, 0, z); add(g); } const h = new THREE.CylinderGeometry(2.6, 2.6, 8, 16); h.rotateX(Math.PI / 2); add(h);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, s = new THREE.BoxGeometry(0.7, R - 2, 1.6); s.translate(0, (R + 2) / 2, 0); s.rotateZ(a); add(s); const b = new THREE.CylinderGeometry(3, 1.7, 3.4, 7); b.rotateZ(0.9); b.translate(0, R + 1.8, 0); b.rotateZ(a); add(b); }
  return l;
}

// Caracol: dos conductos que se enroscan sobre un núcleo, en un plano vertical que mira hacia +z
export function caracol(K) {
  const arc = (r, a0, a1, n, z = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return V(Math.cos(a) * r, Math.sin(a) * r, z); }), D = Math.PI / 180, ref = V(0, 0, 1);
  tubo(K, [V(-128, -92, 8), V(-84, -82, 4), V(-40, -66, 2), ...arc(57, -82 * D, 148 * D, 11), V(-92, 44, -4), V(-150, 52, -34)], 17, { tile: 58, ref, plate: 40, teeth: 30, radial: 34, beltA: 0.9, collar: 3 });
  tubo(K, [V(-70, -116, -8), V(-22, -108, -8), V(30, -92, -8), ...arc(92, -52 * D, 104 * D, 9, -8), V(-72, 98, -14), V(-140, 108, -40)], 11, { tile: 46, ref, plate: 33, teeth: 24, radial: 28, beltA: 2.4, collar: 2 });
  tubo(K, [V(2, -34, 10), V(-18, -44, 12), V(-34, -34, 13), V(-52, -28, 13), V(-84, -38, 12), V(-124, -54, 8)], 6, { tile: 30, ref, plate: 17, teeth: 14, radial: 20, belt: false, collar: 2 });
  tubo(K, [V(12, -38, 16), V(-10, -56, 17), V(-34, -50, 17), V(-56, -42, 16), V(-88, -52, 14), V(-124, -67, 9)], 4, { tile: 24, ref, plate: 13, teeth: 12, radial: 16, belt: false, collar: 2 });
  K.add('armor', loft([oct(-8, 24, -78, -42).map((v) => v.setX(v.x - 142)), oct(14, 20, -76, -46).map((v) => v.setX(v.x - 142)), oct(19, 14, -71, -51).map((v) => v.setX(v.x - 142))], 40));
  const disc = (role, r0, r1, z0, z1, seg = 44) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1); g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); return K.add(role, g); }, aro = (role, R, r, z, seg = 56) => { const g = new THREE.TorusGeometry(R, r, 8, seg); g.translate(0, 0, z); return K.add(role, g); };
  disc('metal', 112, 104, -44, -20); disc('steelT', 38, 37, -20, 4); disc('collar', 34, 33, 4, 10); disc('steel', 30, 29.4, 10, 12); disc('armor', 27, 25, 12, 17); disc('metal', 17, 16, 17, 18); aro('metal', 30.5, 1.1, 10.4); aro('glowW', 35.6, 0.5, 5, 64); aro('glowB', 16.8, 0.45, 18.3, 48);
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; const g = new THREE.CylinderGeometry(k % 3 ? 1 : 1.9, k % 3 ? 1 : 1.9, 3, 10); g.rotateX(Math.PI / 2); g.translate(Math.cos(a) * 31.4, Math.sin(a) * 31.4, 11.5); K.add(k % 3 ? 'metal' : 'frame', g); }
  for (let k = 0; k < 7; k++) tubo0(K, arc(112 + k * 9, (118 + k * 3) * D, (228 - k * 4) * D, 12, -22 - (k % 3) * 7), [4, 2.4, 6, 2, 4.6, 1.6, 5.4][k]);
  for (const [x, y, z, r, k] of [[-30, 150, 120, 330, 2.0], [120, -60, 110, 260, 1.3], [-130, -20, 90, 220, 1.2]]) { K.flood.push([x, y, z, r, k]); } K.lamp(0, 0, 24, 0.8); for (const a of [40, 95, 150, -40]) K.lamp(Math.cos(a * D) * 112, Math.sin(a * D) * 112, 10, 0.7);
}
const tubo0 = (K, P, r) => { for (let i = 0; i < P.length - 1; i++) K.rod('metal', P[i], P[i + 1], r, 10); for (let i = 2; i < P.length - 2; i += 4) K.rod('frame', P[i].clone().lerp(P[i + 1], 0.4), P[i].clone().lerp(P[i + 1], 0.6), r * 1.14, 10); };
export function rotorCaracol() { const l = []; const add = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); l.push(g); }; for (let k = 0; k < 9; k++) { const g = new THREE.BoxGeometry(3.4, 10, 0.8); g.rotateY(0.55); g.translate(0, 9, 0); g.rotateZ(k / 9 * TAU); add(g); } const h = new THREE.CylinderGeometry(4.4, 5.2, 5, 20); h.rotateX(Math.PI / 2); add(h); return l; }

// Volquete y excavadora (instanciados): geometría facetada con color por pieza
export function flota(own, mergeGeometries) {
  const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const A = [0.62, 0.64, 0.67], A2 = [0.36, 0.38, 0.41], D = [0.09, 0.1, 0.12], Y = [0.6, 0.42, 0.14], W = [1.6, 1.8, 2.1];
  const bx = (w, h, d, x, y, z, c, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return paint(g, c); }, wh = (r, w, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, w, 11); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return paint(g, D); }, hub = (r, w, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, w, 7); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return paint(g, A2); };
  const sec = (z, l) => l.map(([x, y]) => V(x, y, z)), lo = (s, c) => paint(loft(s), c);
  const truck = mergeGeometries([bx(5, 1.8, 18, 0, 3.8, 0, D),
    lo([sec(-9.6, [[2.4, 6.4], [5, 8.6], [5.2, 11], [-5.2, 11], [-5, 8.6], [-2.4, 6.4]]), sec(-4, [[2.8, 5], [5, 7.6], [5.3, 12], [-5.3, 12], [-5, 7.6], [-2.8, 5]]), sec(3.6, [[2.8, 5.2], [5, 8], [5.3, 12.4], [-5.3, 12.4], [-5, 8], [-2.8, 5.2]])], A), lo([sec(3.4, [[5.4, 11.9], [5.4, 12.9], [-5.4, 12.9], [-5.4, 11.9]]), sec(9.4, [[4.6, 12.4], [4.6, 13.1], [-4.6, 13.1], [-4.6, 12.4]])], A), bx(9.4, 1.6, 10, 0, 11.6, -3.4, [0.3, 0.31, 0.33], 0.06),
    lo([sec(4.2, [[4.4, 4.6], [4.4, 11], [-1, 11], [-1, 4.6]]), sec(8, [[4.4, 4.6], [4.2, 10.4], [-0.8, 10.4], [-1, 4.6]]), sec(9.4, [[4.2, 4.6], [4, 8], [-0.8, 8], [-1, 4.6]])], Y), bx(3.2, 3.4, 4.4, -2.8, 6, 6.4, A2), bx(4, 1.1, 0.3, 1.7, 9.3, 8.7, [1.4, 0.7, 0.24]), bx(1.4, 0.8, 0.3, 3.2, 5.4, 9.5, W), bx(1.4, 0.8, 0.3, -3.2, 5.4, 9.5, W), bx(9, 1.2, 1, 0, 3.6, 9.4, Y),
    ...[-1, 1].flatMap((s) => [6, -2.6, -6.8].flatMap((z) => [wh(2.6, 2.4, s * 4.4, 2.6, z), hub(1.2, 2.7, s * 4.4, 2.6, z)]))], false);
  const digger = mergeGeometries([...[-1, 1].flatMap((s) => [lo([sec(-8, [[1.5, 1.2], [1.5, 2.8], [-1.5, 2.8], [-1.5, 1.2]]), sec(-6, [[1.5, 0], [1.5, 3.8], [-1.5, 3.8], [-1.5, 0]]), sec(6, [[1.5, 0], [1.5, 3.8], [-1.5, 3.8], [-1.5, 0]]), sec(8, [[1.5, 1.2], [1.5, 2.8], [-1.5, 2.8], [-1.5, 1.2]])].map((q) => q.map((v) => v.setX(v.x + s * 4.6))), D), hub(1.3, 3.4, s * 4.6, 1.9, 5.6), hub(1.3, 3.4, s * 4.6, 1.9, -5.6)]), bx(6, 1.6, 6, 0, 4, 0, D),
    lo([sec(-8.4, [[4.2, 5], [4.6, 8.6], [-4.6, 8.6], [-4.2, 5]]), sec(-3, [[4.8, 4.8], [4.8, 10.2], [-4.8, 10.2], [-4.8, 4.8]]), sec(4, [[4.6, 4.8], [4.4, 8.4], [-4.4, 8.4], [-4.6, 4.8]])], A), lo([sec(-1, [[-1.2, 8], [-1.2, 12.6], [-4.6, 12.6], [-4.6, 8]]), sec(4.6, [[-1.2, 7.4], [-1.4, 12], [-4.4, 12], [-4.6, 7.4]])], Y), bx(2.8, 2.2, 0.3, -2.9, 10.6, 4.6, [1.4, 0.7, 0.24]), bx(7, 2, 2.6, 0, 11, -6, A2),
    paint(beam(V(1.6, 8, 2), V(1.6, 18, 13), 2.2, 3, 1.8, 2.4), A), paint(beam(V(1.6, 18, 12), V(1.6, 7, 23), 1.8, 2.6, 1.4, 1.6), Y), paint(beam(V(1.6, 9, 4), V(1.6, 15.6, 11), 0.8, 0.8, 0.8, 0.8), A2), paint(beam(V(1.6, 19.6, 11), V(1.6, 15, 17.6), 0.8, 0.8, 0.8, 0.8), A2),
    lo([sec(19.5, [[4.8, 2.4], [4.8, 6.6], [-1.6, 6.6], [-1.6, 2.4]]), sec(23, [[4.8, 1.2], [4.8, 8], [-1.6, 8], [-1.6, 1.2]]), sec(25.6, [[4.8, 2.4], [4.8, 3.4], [-1.6, 3.4], [-1.6, 2.4]])], D), bx(1.2, 0.8, 0.3, 3.4, 7.6, 4.2, W)], false);
  own.push(truck, digger); return { truck, digger };
}

// Ciudadela del horizonte: anillo de muros con contrafuertes inclinados, espina central y cruceros (referencia de Dear). Se ve de lejos, a contraluz.
export function ciudadela(K) {
  const box = (w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); return K.add('mega', g); }, r = rnd(1984), R = (a, b) => a + (b - a) * r();
  const sector = (r0, r1, h0, h1, a0, a1, n = 7) => { const secs = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n, c = Math.cos(a), s = Math.sin(a); secs.push([[r0, h0], [r1 + 14, h0], [r1, h1], [r0, h1]].map(([q, y]) => V(c * q, y, s * q))); } K.add('mega', loft(secs.map((q) => q.slice().reverse()), 60)); };
  const N = 13; for (let k = 0; k < N; k++) {
    const a = (k + 0.5) / N * TAU, b = (k + 1.5) / N * TAU, h = R(66, 118), low = k % 4 === 1;
    sector(330, 372, -40, low ? 34 : h, a, b); if (!low) { sector(292, 330, -40, h * 0.62, a, b); sector(338, 366, h, h + 12, a + 0.05, b - 0.06, 5); for (const q of [0.25, 0.55, 0.8]) { const e = a + (b - a) * q; box(R(8, 20), R(8, 22), R(8, 18), Math.cos(e) * 352, h + 8, Math.sin(e) * 352, -e); } }
    // contrafuerte: ancho abajo y hacia fuera, recto por dentro
    const H = [330, 236, 290, 212, 352, 262][k % 6] + R(-10, 10), w = R(24, 32), c = Math.cos(a), s = Math.sin(a), P = (q, y, t) => V(c * q - s * t, y, s * q + c * t);
    const sec = (y, f) => [P(306, y, -w * f), P(372 + 70 * (1 - y / H) + 24, y, -w * f), P(372 + 70 * (1 - y / H) + 24, y, w * f), P(306, y, w * f)]; K.add('mega', loft([sec(-40, 1.15), sec(H * 0.55, 0.95), sec(H, 0.8)], 60)); { const q = P(372 + 70 * 0.45 + 25.5, H * 0.55, 0), e = P(372 + 25.5, H * 0.97, 0); K.rod('glowW', q, e, 1.5, 4); if (k % 2) K.rod('glowA', P(372 + 90, H * 0.1, -w * 0.5), P(372 + 70 * 0.7 + 25.5, H * 0.3, -w * 0.5), 1.3, 4); }
    box(R(18, 40), R(10, 26), R(14, 26), c * 344, H - 1, s * 344, -a); if (k % 3 === 0) { K.rod('metal', V(c * 350, H, s * 350), V(c * 350, H + R(50, 90), s * 350), 1.6, 5, 0.5); K.lamp(c * 350, H + 24, s * 350, 1.6, k % 2 === 0); }
  }
  // espina y cruceros sobre pilares, calados por debajo
  box(58, 74, 720, 0, 206, 0); box(40, 26, 540, 0, 280, 24); for (let k = -4; k <= 4; k++) { box(46, 250, 22, 0, -40, k * 82); box(R(16, 40), R(14, 40), R(18, 44), R(-8, 8), 304, k * 62); }
  K.add('mega', loft([[-70, 0], [70, 0]].map(([z]) => [V(-62, -40, z + 40), V(62, -40, z + 40), V(34, 430, z * 0.7 + 40), V(-34, 430, z * 0.7 + 40)]), 60)); K.rod('metal', V(0, 430, 40), V(0, 560, 40), 3, 6, 0.8); K.lamp(0, 562, 40, 2.4, true); for (const x of [-1, 1]) K.rod('glowW', V(x * 50, 120, 110), V(x * 37, 400, 92), 1.6, 4);
  for (const z of [-190, 130]) { box(640, 28, 28, 0, 150, z); for (const x of [-250, -140, 140, 250]) box(20, 190, 22, x, -40, z); box(230, 150, 54, 165, -40, z - 20); }
  box(150, 120, 110, 170, -40, 215); box(120, 90, 130, -180, -40, -240); K.stamp(0, 0, 60, 320); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; K.stamp(Math.cos(a) * 350, Math.sin(a) * 350, 34, 190); }
}
export function megaMaterial() {                                   // hormigón con plantas: franjas de sombra y ventanas sueltas
  const m = new THREE.MeshStandardMaterial({ color: 0x8b929c, roughness: 0.94, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; varying vec3 vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed,1.0)).xyz; vGN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vGW; varying vec3 vGN; vec3 gE; float gh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x), mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n = normalize(vGN); float ve = 1.0 - smoothstep(0.4, 0.6, abs(n.y)), u = abs(n.x) > abs(n.z) ? vGW.z : vGW.x, fp = length(fwidth(vGW));
          vec2 zona = floor(vec2(u / 62.0, vGW.y / 46.0)); float pis = step(0.46, gh(zona + 3.0)) * ve, ch = gn(vec2(u * 0.09, vGW.y * 0.012));
          float f = fract(vGW.y / 6.0), lo = smoothstep(0.3, 0.42, f) * (1.0 - smoothstep(0.86, 0.96, f)), a = clamp(1.5 - fp / 5.0, 0.0, 1.0);
          diffuseColor.rgb *= (0.72 + 0.4 * ch) * mix(1.0, mix(0.72, 1.0 - 0.62 * lo, a), pis);
          vec2 v = vec2(floor(u / 7.0), floor(vGW.y / 6.0)); float on = step(0.93, gh(v + 0.5)) * step(0.35, gh(zona + 11.0)), w = lo * smoothstep(0.1, 0.2, fract(u / 7.0)) * (1.0 - smoothstep(0.8, 0.9, fract(u / 7.0)));
          gE = mix(vec3(1.0, 0.62, 0.3), vec3(0.7, 0.86, 1.1), step(0.72, gh(v + 9.0))) * on * pis * mix(0.4, w, a) * 2.6; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gE;');
  };
  m.customProgramCacheKey = () => 'lunaMega'; return m;
}
