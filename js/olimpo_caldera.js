// OLYMPUS · la bajada a la caldera (dic. 2026, Dear): donde el domo asoma sobre el cráter cuelga una ciudad escalonada, oscura,
// que desciende 2,4 km hasta el fondo. Terrazas partidas en bloques, contrafuertes, agujas y puentes; en los costados, repisas, rampas en
// zigzag y ascensores agarrados a la pared; abajo, un asentamiento con plataformas circulares y calzadas de luz.
// Todo va en una sola malla. aF = (cota del pie de la pieza, semilla, tipo): tipo 0 cuerpo · 1 ámbar · 2 blanco frío · 3 rojo · 4 calzada tenue.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmosGLSL, registerAtmos } from './atmosphere.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

export function buildBajada({ world, own, dm, cal, piso, uT }) {
  const T0 = performance.now(), L = []; let a0 = 9157; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, R = (a, b) => a + (b - a) * r();
  const put = (g, pie, tipo = 0, sem = r()) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); const n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = pie; f[i * 3 + 1] = sem; f[i * 3 + 2] = tipo; } h.setAttribute('aF', new THREE.BufferAttribute(f, 3)); L.push(h); };
  const caja = (x, y0, y1, z, w, d, ry, pie = y0, tipo = 0) => { const g = new THREE.BoxGeometry(w, y1 - y0, d); g.rotateY(ry); g.translate(x, (y0 + y1) / 2, z); put(g, pie, tipo); };
  const q0 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), barra = (a, b, w, h, tipo = 0, pie = Math.min(a.y, b.y) - 400) => { const d = b.clone().sub(a), l = d.length(); if (l < 1) return; d.divideScalar(l); const s = Math.abs(d.y) > 0.97 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), g = new THREE.BoxGeometry(w, h, l); g.applyMatrix4(m4.makeBasis(x, y, d).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); put(g, pie, tipo); };
  // coordenadas del domo: ángulo alrededor de su centro (aC = hacia el centro del cráter) y distancia con la misma ondulación que el escarpe
  const aC = Math.atan2(cal.z - dm.z, cal.x - dm.x), P = (a, ro) => { const k = ro * (1 + 0.05 * Math.sin((a < 0 ? a + TAU : a) * 3 + 0.7) * Math.min(1, ro / dm.R)); return [dm.x + Math.cos(a) * k, dm.z + Math.sin(a) * k]; }, dC = (x, z) => Math.hypot(x - cal.x, z - cal.z);
  // bloque curvo: sector entre dos distancias y dos ángulos, con el frente en talud
  const bloque = (a1, a2, r0, r1, y0, y1, talud = 0, pie = y0) => { const n = Math.max(1, Math.ceil((a2 - a1) * r1 / 170)), pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = a1 + (a2 - a1) * i / n, A = P(a, r0), B = P(a, r1 + talud), C = P(a, r1); pos.push(A[0], y0, A[1], B[0], y0, B[1], C[0], y1, C[1], A[0], y1, A[1]); } for (let i = 0; i < n; i++) { const b = i * 4, d = b + 4; idx.push(b + 3, d + 3, b + 2, d + 3, d + 2, b + 2, b + 1, b + 2, d + 1, b + 2, d + 2, d + 1); } const e = n * 4; idx.push(0, 3, 1, 3, 2, 1, e, e + 1, e + 3, e + 3, e + 1, e + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); g.dispose(); h.computeVertexNormals(); put(h, pie); };
  const canto = (a1, a2, ro, y, w, h, tipo) => { const n = Math.max(1, Math.ceil((a2 - a1) * ro / 200)); for (let i = 0; i < n; i++) { const A = P(a1 + (a2 - a1) * i / n, ro), B = P(a1 + (a2 - a1) * (i + 1) / n, ro); barra(V(A[0], y, A[1]), V(B[0], y, B[1]), w, h, tipo); } };

  // ── Terrazas ──
  // nada sube por encima del borde: desde la pista la silueta del domo tiene que quedar limpia
  const yT = [-40, -210, -410, -640, -900, -1130, -1380, -1640, -1880, -2110, -2320], rT = [5590, 5680, 5850, 5930, 6080, 6300, 6390, 6570, 6830, 6960, 7230], N = yT.length;
  for (let j = 0; j < N; j++) {
    const y1 = yT[j], y0 = j < N - 1 ? yT[j + 1] : -2640, ro = rT[j]; let a = aC - 0.92;
    while (a < aC + 0.92) {
      const w = R(95, 290) / ro, am = a + w / 2, [x, z] = P(am, ro), [xi, zi] = P(am, ro - 170), g = piso(x, z), dentro = dC(xi, zi) < cal.r + 40 && g < y1 - 40;
      if (dentro) {
        const hueco = r() < 0.07 && j > 1, of = hueco ? -R(150, 240) : R(-55, 70), top = y1 + (j && r() < 0.16 ? R(50, 150) : R(-26, 34)), tal = r() < 0.4 ? R(20, 90) : 0;
        bloque(a, a + w * 0.985, ro - 560, ro + of, Math.max(y0 - 130, g - 120), top, tal, y0);
        // segundo cuerpo retranqueado, casetas y mástiles sobre la terraza
        if (j && r() < 0.62) bloque(a + w * R(0.04, 0.2), a + w * R(0.72, 0.95), ro - 520, ro + of - R(36, 95), top - 5, top + R(34, 120), 0, top);
        for (let k = 0; k < 3; k++) if (r() < 0.6 && j) { const b = a + w * R(0.1, 0.9), [px, pz] = P(b, ro + of - R(14, 60)), e = R(14, 42); caja(px, top - 4, top + R(14, 74), pz, e, e * R(0.7, 1.8), -b, top); }
        if (j > 1 && r() < 0.13) { const [px, pz] = P(am, ro + of - 30), h = R(110, 260); caja(px, top, top + h, pz, 13, 13, 0, top); caja(px, top + h, top + h + 17, pz, 17, 17, 0, 0, 3); }
        // luz: línea corrida en el canto de unas terrazas sí y otras no, con interrupciones; puertas iluminadas al pie
        if (!hueco && r() < (j % 3 === 0 ? 0.86 : 0.07)) canto(a + w * 0.04, a + w * 0.95, ro + of + 5, top - 13, 7, 9, j % 3 === 0 ? 4 : 1);
        if (r() < 0.09) { const [px, pz] = P(a + w * R(0.2, 0.8), ro + of + tal * 0.8 + 5); caja(px, y0 + 12, y0 + R(44, 84), pz, 12, R(22, 46), -am, y0, r() < 0.3 ? 2 : 1); }
      }
      a += w;
    }
  }
  // contrafuertes: espolones que bajan varios niveles, con una arista de luz en los mayores
  for (let k = 0; k < 25; k++) {
    const a = aC + (k - 12) / 12 * 0.56 + R(-0.012, 0.012), gr = k % 4 === 0, j0 = gr ? 0 : Math.floor(R(1, 5)), j1 = Math.min(N - 1, gr ? N - 1 : j0 + 3 + Math.floor(r() * 4)), w = (gr ? R(84, 120) : R(38, 70)) / 6300; const [x, z] = P(a, rT[j1]); if (piso(x, z) > yT[j1] - 60 || dC(x, z) > cal.r - 420) continue;
    for (let j = j0; j < j1; j++) bloque(a - w / 2, a + w / 2, rT[j] - 260, rT[j] + (gr ? 190 : 105), yT[j + 1] - 60, yT[j] + (j === j0 && j0 ? R(70, 170) : 14), (rT[j + 1] - rT[j]) * 0.8, yT[j + 1]);
    if (gr) { for (let j = j0; j < j1; j++) { const A = P(a, rT[j] + 197), B = P(a, rT[j] + 197 + (rT[j + 1] - rT[j]) * 0.8); barra(V(A[0], yT[j] - 10, A[1]), V(B[0], yT[j + 1] + 40, B[1]), 9, 9, k % 8 === 0 ? 2 : 1); } for (const jt of [3, 7]) { const [tx, tz] = P(a, rT[jt] + 150), b = yT[jt]; caja(tx, b - 60, b + 360, tz, 70, 70, -a, b); caja(tx, b + 360, b + 520, tz, 24, 24, -a, b); caja(tx, b + 520, b + 540, tz, 24, 24, 0, 0, 3); } }
  }
  // puentes entre espolones
  for (let k = 0; k < 22; k++) { const a = aC + R(-0.42, 0.42), j = 1 + Math.floor(r() * 8), y = yT[j] + R(30, 120), A = P(a, rT[j] + 130), B = P(a + R(0.04, 0.09), rT[j] + 130); if (piso(A[0], A[1]) > y - 200 || piso(B[0], B[1]) > y - 200) continue; barra(V(A[0], y, A[1]), V(B[0], y, B[1]), 26, 17, 0, y - 60); barra(V(A[0], y + 12, A[1]), V(B[0], y + 12, B[1]), 6, 6, 4); }

  // ── Costados: la pared del cráter a un lado y otro ──
  const th0 = Math.atan2(dm.z - cal.z, dm.x - cal.x), radio = (th, y) => { let lo = cal.r - 1500, hi = cal.r + 60; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (piso(cal.x + Math.cos(th) * m, cal.z + Math.sin(th) * m) > y) hi = m; else lo = m; } return (lo + hi) / 2; }, W = (th, y, sal = 0) => { const q = radio(th, y) - sal; return V(cal.x + Math.cos(th) * q, y, cal.z + Math.sin(th) * q); };
  for (const sg of [-1, 1]) {
    // repisas: más grandes y juntas cerca del domo, se deshacen al alejarse
    for (let k = 0; k < 230; k++) { const t = Math.pow(r(), 2.2), th = th0 + sg * (0.2 + 0.23 * t), y = -170 - 2180 * Math.pow(r(), 0.9), f = 1 - t, w = R(60, 150) + 260 * f * r(), sal = R(34, 80) + 150 * f * r(), h = sal * 5 + R(60, 160) + 200 * f * r(), p = W(th, y, sal * 0.5 - 60); caja(p.x, y - h, y + R(0, 30), p.z, sal + 180, w, -th, y - h - 40); if (r() < 0.5) caja(W(th, y, sal * 0.3).x, y, y + R(24, 90), W(th, y, sal * 0.3).z, sal * 0.6, w * R(0.3, 0.7), -th, y); if (r() < 0.2 * f + 0.05) { const q = W(th, y, sal + 32), d = V(-Math.sin(th), 0, Math.cos(th)).multiplyScalar(w * 0.44); barra(q.clone().sub(d), q.clone().add(d), 7, 8, r() < 0.15 ? 2 : 4); } }
    // cornisas corridas que prolongan los niveles de las terrazas y se agotan en la roca, cada una con su largo; pilastras debajo
    for (let j = 0; j < N; j++) { const y = Math.min(-150, yT[j] + R(-20, 20)), l = R(0.13, 0.24) + (j % 3 === 0 ? 0.17 : 0), n = Math.ceil(l * 60), g0 = R(85, 130); let ant = null; for (let i = 0; i <= n; i++) { const f = 1 - i / n, th = th0 + sg * (0.2 + l * i / n), sal = 62 + g0 * Math.pow(f, 0.7), p = W(th, y, sal * 0.5 - 100); if (ant) { barra(ant, p, sal + 210, 62 + 70 * f, 0, y - 60); if (j % 3 === 0 && r() < 0.85) { const o = W(th, y, sal + 8), o0 = W(th - sg * l / n, y, sal + 10); barra(o0, o, 7, 8, 4); } if (r() < 0.8 * f + 0.2) { const e = sal * R(0.6, 0.95); caja(p.x, y - e * 5 - 80, Math.min(-10, y + R(10, 60 + 190 * f * r())), p.z, e + 140, R(26, 80), -th, y - e * 4); } } ant = p; } }
    // rampas en zigzag del borde al fondo
    for (let k = 0; k < 2; k++) { let th = th0 + sg * (0.3 + 0.15 * k), dir = sg; const paso = 265; for (let y = -190; y > -2360; y -= paso) { const n = 5, th2 = th + dir * 0.075; let ant = W(th, y, 40); for (let i = 1; i <= n; i++) { const p = W(th + (th2 - th) * i / n, y - paso * i / n, 40); barra(ant, p, 46, 24, 0, y - paso); barra(ant.clone().setY(ant.y + 15), p.clone().setY(p.y + 15), 8, 6, 4); ant = p; } const e = W(th2, y - paso, 50); caja(e.x, y - paso - 80, y - paso + 46, e.z, 130, 130, -th2, y - paso - 80); caja(e.x, y - paso + 46, y - paso + 56, e.z, 34, 34, 0, 0, 1); th = th2; dir = -dir; } }
    // ascensores: raíles verticales con cabinas encendidas
    for (let k = 0; k < 4; k++) { const th = th0 + sg * (0.255 + k * 0.085); let ant = W(th, -60, 26); for (let y = -300; y >= -2460; y -= 240) { const p = W(th, y, 26); barra(ant, p, 24, 24, 0, y); if (k % 2 === 0) barra(ant.clone().lerp(p, 0.1), ant.clone().lerp(p, 0.62), 9, 34, 2); ant = p; } const t = W(th, -40, -20); caja(t.x, -260, 10 + 30 * r(), t.z, 90, 110, -th, -260); for (let i = 0; i < 2; i++) { const c = W(th, R(-2200, -500), 60); caja(c.x, c.y, c.y + 46, c.z, 44, 44, -th, 0, 1); } }
  }

  // ── Fondo ──
  const suelo = (a, ro) => { const [x, z] = P(a, ro); return [x, piso(x, z), z]; }, plano = (x, z) => dC(x, z) < cal.r - 1420;
  const anillo = (x, z, rad) => { const y = piso(x, z) + 26; for (const [q0r, q1r, h] of [[0.9, 1, 30], [0.66, 0.74, 48], [0.42, 0.52, 40], [0, 0.26, 84]]) { const n = 26; let s = r() * TAU; for (let i = 0; i < n; i++) { const b1 = s + i / n * TAU, b2 = b1 + TAU / n; if (q0r && r() < 0.14) continue; const g = new THREE.BufferGeometry(), c = (b, q) => [x + Math.cos(b) * rad * q, z + Math.sin(b) * rad * q], A = c(b1, q0r), B = c(b1, q1r), C = c(b2, q1r), D = c(b2, q0r), yb = y - 90, yt = y + h, f = (p, yy) => [p[0], yy, p[1]], v = []; const qd = (p1, p2, p3, p4) => v.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4); qd(f(A, yt), f(D, yt), f(C, yt), f(B, yt)); qd(f(B, yb), f(B, yt), f(C, yt), f(C, yb)); if (q0r) qd(f(D, yb), f(D, yt), f(A, yt), f(A, yb)); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); put(g, y); if (q0r && i % 2) barra(V(B[0], yt - 6, B[1]).lerp(V(x, yt - 6, z), -0.008), V(C[0], yt - 6, C[1]).lerp(V(x, yt - 6, z), -0.008), 8, 8, 4); } } for (let k = 0; k < 16; k++) { const b = r() * TAU, q = rad * 0.2 * Math.sqrt(r()), e = rad * R(0.05, 0.11); caja(x + Math.cos(b) * q, y + 80, y + 80 + rad * R(0.12, 0.5), z + Math.sin(b) * q, e, e, b, y + 80); } caja(x, y + 80, y + 80 + rad * 1.15, z, rad * 0.045, rad * 0.045, 0, y); caja(x, y + 80 + rad * 1.15, y + 100 + rad * 1.15, z, 22, 22, 0, 0, 3); };
  for (const [a, ro, rad] of [[-0.05, 8300, 430], [0.2, 7900, 300], [-0.27, 8020, 330], [0.1, 9250, 340], [-0.2, 9350, 260], [0.33, 8750, 230]]) { const [x, , z] = suelo(aC + a, ro); if (plano(x, z)) anillo(x, z, rad); }
  // zócalos: grandes escalones que reparten la base sobre el suelo, cada vez más rotos
  for (const [r0, r1, h, an, pr] of [[7050, 7480, 150, 0.5, 1], [7400, 7800, 88, 0.44, 0.9], [7740, 8230, 46, 0.36, 0.72], [8200, 8700, 24, 0.27, 0.5]]) { let a = aC - an; while (a < aC + an) { const w = R(170, 420) / r1, am = a + w / 2, e = r1 + R(-90, 70) * (2 - pr), [x, z] = P(am, r1 - 120), y = piso(x, z); if (r() < pr && plano(x, z)) { bloque(a, a + w * 0.97, r0, e, y - 120, y + h + R(-8, 10), h * 0.35, y); if (r() < 0.55) canto(a + w * 0.06, a + w * 0.9, e + 4, y + h - 10, 7, 7, 4); } a += w; } }
  // manzanas: densas al pie, sueltas lejos; calles orientadas al domo
  for (let k = 0; k < 820; k++) { const t = Math.pow(r(), 2.1), ro = 7260 + 110 * Math.round(21 * t), a = aC + R(-0.44, 0.44) * (1 - 0.42 * t), [x, y, z] = suelo(a, ro); if (!plano(x, z) && y > -2380) continue; const q = Math.round((a - aC) * ro / 210), cl = Math.abs((a - aC) * ro / 210 - q); if (cl > 0.4) continue; const e = R(34, 110), h = (R(26, 120) + (r() < 0.12 ? R(120, 330) : 0)) * (1.15 - 0.7 * t); const zo = ro < 7480 ? 140 : ro < 7800 ? 80 : 0; caja(x, y - 50, y + zo + h, z, e, e * R(0.6, 1.7), -a, y + zo); if (zo) continue; if (r() < 0.4) caja(x, y + h, y + h + R(14, 60), z, e * 0.55, e * 0.6, -a, y + h); if (h > 190) caja(x, y + h + 50, y + h + 64, z, 16, 16, 0, 0, 3); }
  // calzadas: radiales desde el pie y dos anulares
  const via = (pts, tipo) => { for (let i = 0; i < pts.length - 1; i++) barra(V(pts[i][0], pts[i][1] + 16, pts[i][2]), V(pts[i + 1][0], pts[i + 1][1] + 16, pts[i + 1][2]), 13, 8, tipo); };
  for (const [a, l] of [[-0.31, 1900], [-0.16, 3300], [-0.05, 1000], [0.05, 4200], [0.15, 2500], [0.27, 1700]]) { const p = []; for (let i = 0; i <= 16; i++) p.push(suelo(aC + a * (1 - 0.3 * i / 16), 7200 + l * i / 16)); via(p, 4); }
  for (const ro of [7620, 8750]) { const p = []; for (let i = 0; i <= 30; i++) { const s = suelo(aC - 0.36 + 0.72 * i / 30, ro); if (plano(s[0], s[2])) p.push(s); } via(p, 4); }

  const g = mergeGeometries(L, false); L.forEach((q) => q.dispose()); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { uT }, vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aF; varying vec3 vW, vN, vF; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vF = aF; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}` });
  registerAtmos(m, () => `#include <common>\n#include <logdepthbuf_pars_fragment>
    varying vec3 vW, vN, vF; uniform float uT; ${atmosGLSL()}
    float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(oh(i), oh(i+vec2(1,0)), f.x), mix(oh(i+vec2(0,1)), oh(i+vec2(1,1)), f.x), f.y); }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 ray = vW - cameraPosition; float d = length(ray); ray /= d; float a = fogAmount(cameraPosition, ray, d, 0.00003), baj = smoothstep(200.0, -2500.0, vW.y), pista = 1.0 - smoothstep(250.0, 1500.0, cameraPosition.y); vec3 c;
      if (vF.z > 0.5) { float w = 1.0 - smoothstep(6000.0, 26000.0, d) * 0.6; c = vF.z < 1.5 ? vec3(2.9, 1.25, 0.36) : vF.z < 2.5 ? vec3(2.0, 2.3, 2.5) : vF.z < 3.5 ? vec3(3.2, 0.2, 0.08) * (0.55 + 0.45 * sin(uT * 1.7 + vF.y * 40.0)) : vec3(1.25, 0.45, 0.11) * (0.45 + 0.75 * step(0.3, oh(floor(vW.xz / 70.0)))); c *= w * (1.0 - 0.6 * pista); a *= 0.6; }
      else {
        vec3 n = normalize(vN); if (dot(n, ray) > 0.0) n = -n; float te = smoothstep(0.6, 0.9, n.y), u = dot(vW.xz, normalize(vec2(-n.z, n.x) + 1e-4)), y = vW.y - vF.x, fw = max(length(fwidth(vW.xz)), fwidth(vW.y));
        // cada cuerpo con su tono, paneles grandes, plantas y costillas
        float pan = oh(floor(vec2(u / 74.0, vW.y / 46.0)) + vF.y * 9.0), det = clamp(1.4 - fw / 22.0, 0.0, 1.0), pl = smoothstep(0.62, 0.8, fract(vW.y / 23.0)), co = smoothstep(0.7, 0.82, fract(u / 37.0));
        c = mix(vec3(0.030, 0.0125, 0.0125), vec3(0.062, 0.027, 0.02), vF.y * 0.75 + 0.25 * pan) * (1.0 - det * (0.34 * pl + 0.26 * co * step(0.5, vF.y)));
        c *= mix(0.62 + 0.5 * max(0.0, dot(n, normalize(vec3(-SUN_DIR.x, 0.5, -SUN_DIR.z)))), 1.0, te); c = mix(c, vec3(0.092, 0.033, 0.018) * (0.7 + 0.5 * on(vW.xz / 60.0)), te * 0.85);                  // las cubiertas recogen el cielo
        c *= mix(0.5, 1.0, smoothstep(0.0, 95.0, y)) * (1.0 - te) + te;                                                                                       // sombra al pie
        float ba = step(0.56, oh(vec2(floor(u / 210.0), floor(vF.x / 40.0)) + 3.0)) * (1.0 - te); c += vec3(0.95, 0.33, 0.07) * ba * exp(-max(0.0, y) / 42.0) * 0.3 * (0.5 + 0.8 * on(vec2(u / 40.0, vF.y * 30.0)));      // bañadores de luz al pie de algunas fachadas
        // ventanas agrupadas por barrios, nunca repartidas por igual
        vec2 q = vec2(u / 33.0, vW.y / 23.0), ce = floor(q), f = (fract(q) - 0.5) * vec2(33.0, 23.0); float rw = max(5.5, fw * 0.62), ba2 = smoothstep(0.54, 0.72, on(vec2(u / 260.0 + vF.y * 5.0, vW.y / 190.0))), on1 = step(1.0 - 0.27 * ba2 - 0.006, oh(ce + vF.y * 17.0)) * (1.0 - te);
        c += mix(vec3(1.0, 0.5, 0.17), vec3(0.85, 0.94, 1.0), step(0.86, oh(ce + 7.0))) * on1 * (1.0 - smoothstep(rw * 0.55, rw, max(abs(f.x) * 0.62, abs(f.y)))) * 1.7 * pow(min(1.0, 5.5 / rw), 1.6) * step(0.22, vF.y);
      }
      c = mix(c, skyColor(ray), min(0.3, 0.01 + a * (0.1 + 0.14 * baj)) + 0.34 * pista * smoothstep(3000.0, 9000.0, d));
      gl_FragColor = vec4(c, 1.0);
    }`);
  const me = new THREE.Mesh(g, m); me.name = 'OLIMPO | bajada'; me.userData.noChunk = true; world.add(me); own.push(g, m);
  console.info(`[SRS] OLIMPO: bajada a la caldera · ${Math.round(g.attributes.position.count / 3000)}k triángulos · ${(performance.now() - T0).toFixed(0)} ms`);
}
