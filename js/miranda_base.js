// MIRANDA · la Corona de Verona (dic. 2026, Dear): un solo hábitat, asomado al borde de Verona Rupes. Inspirado en el domo de
// OLYMPUS pero de otra familia: en lugar de una cáscara monolítica, una corona de nervios oscuros que se abren alrededor de una
// cúpula baja de paneles de hielo, con óculo y aguja. Media corona vuela sobre el vacío y de ella cuelga, pegada a la pared,
// una ciudad vertical de plataformas que se estrecha al bajar; un ascensor llega al fondo del corte. En el suelo, un zócalo
// de anillos y una calzada de luz hasta la pista.
// Una sola malla. aF = (cota del pie, semilla, tipo): 0 cuerpo · 1 ámbar · 2 blanco frío · 3 rojo · 4 línea cian · 5 cúpula de hielo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmosGLSL, registerAtmos } from './atmosphere.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

export function buildCorona({ world, own, piso, rimQ, cara, rim, cerca, FLOOR, uT }) {
  const T0 = performance.now(), L = []; let a0 = 4271; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, R = (a, b) => a + (b - a) * r();
  const put = (g, pie, tipo = 0, sem = r()) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); if (!h.attributes.normal) h.computeVertexNormals(); const n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = pie; f[i * 3 + 1] = sem; f[i * 3 + 2] = tipo; } h.setAttribute('aF', new THREE.BufferAttribute(f, 3)); L.push(h); };
  const caja = (x, y0, y1, z, w, d, ry, pie = y0, tipo = 0) => { const g = new THREE.BoxGeometry(w, y1 - y0, d); g.rotateY(ry); g.translate(x, (y0 + y1) / 2, z); put(g, pie, tipo); };
  const m4 = new THREE.Matrix4(), barra = (a, b, w, h, tipo = 0, pie = Math.min(a.y, b.y) - 300) => { const d = b.clone().sub(a), l = d.length(); if (l < 1) return; d.divideScalar(l); const s = Math.abs(d.y) > 0.97 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), g = new THREE.BoxGeometry(w, h, l); g.applyMatrix4(m4.makeBasis(x, y, d).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); put(g, pie, tipo); };
  const torno = (perfil, x, y, z, n, tipo, pie = y, a1 = 0, a2 = TAU) => { const g = new THREE.LatheGeometry(perfil.map(([q, h]) => new THREE.Vector2(Math.max(0.01, q), h)), n, a1, a2 - a1); g.translate(x, y, z); put(g, pie, tipo); };

  // hoja: sección rectangular que se estrecha a lo largo de un camino; ancho en el sentido del giro y grueso radial
  const hoja = (pts, ax, w0, w1, t0, t1, pie, tipo = 0, sem = 0.05) => {
    const pos = [], n = pts.length, c = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = w0 + (w1 - w0) * t, th = t0 + (t1 - t0) * t, p = pts[i], rx = p.x - ax.x, rz = p.z - ax.z, rl = Math.hypot(rx, rz) || 1, ux = rx / rl, uz = rz / rl;
      c.push([V(p.x - uz * w / 2 - ux * th / 2, p.y, p.z + ux * w / 2 - uz * th / 2), V(p.x + uz * w / 2 - ux * th / 2, p.y, p.z - ux * w / 2 - uz * th / 2), V(p.x + uz * w / 2 + ux * th / 2, p.y, p.z - ux * w / 2 + uz * th / 2), V(p.x - uz * w / 2 + ux * th / 2, p.y, p.z + ux * w / 2 + uz * th / 2)]); }
    const q = (a, b, cc, d) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, cc.x, cc.y, cc.z, a.x, a.y, a.z, cc.x, cc.y, cc.z, d.x, d.y, d.z);
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) q(c[i][k], c[i][(k + 1) % 4], c[i + 1][(k + 1) % 4], c[i + 1][k]);
    q(c[n - 1][0], c[n - 1][1], c[n - 1][2], c[n - 1][3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); put(g, pie, tipo, sem);
  };
  // ── Sitio: el punto del borde al este de la recta, a ~2,3 km de la pista ──
  let best = null; for (const [x, z] of rim) { const d = Math.hypot(x - 3466, z - 1213); if (!best || d < best.d) best = { x, z, d }; }
  const RC = 640, e = 40, s1 = rimQ(best.x + e, best.z).sd - rimQ(best.x - e, best.z).sd, s2 = rimQ(best.x, best.z + e).sd - rimQ(best.x, best.z - e).sd, nl = Math.hypot(s1, s2), nv = { x: s1 / nl, z: s2 / nl };   // nv: hacia el vacío
  const cx = best.x - nv.x * RC * 0.42, cz = best.z - nv.z * RC * 0.42, y0 = piso(cx, cz) + 4, aV = Math.atan2(nv.z, nv.x);
  const P = (a, q) => [cx + Math.cos(a) * q, cz + Math.sin(a) * q], vacio = (x, z) => rimQ(x, z).sd > -6;
  const suelo = (x, z) => (vacio(x, z) ? null : piso(x, z));

  // ── Zócalo: anillos concéntricos partidos, solo sobre la meseta ──
  for (const [q0, q1, h, hue] of [[RC * 1.02, RC * 1.12, 26, 0.06], [RC * 1.2, RC * 1.27, 14, 0.12], [RC * 1.36, RC * 1.4, 8, 0.25], [RC * 1.55, RC * 1.58, 5, 0.4]]) {
    const n = Math.ceil(TAU * q1 / 60); for (let i = 0; i < n; i++) { if (r() < hue) continue; const b1 = i / n * TAU, b2 = (i + 0.93) / n * TAU, m = (b1 + b2) / 2, [x, z] = P(m, (q0 + q1) / 2); if (vacio(x, z)) continue; const g0 = piso(x, z); torno([[q0, 0], [q1, 0], [q1, h], [q0 + 2, h + 2]], cx, g0 - 30, cz, 2, 0, g0, b1, b2); if (i % 2) torno([[q1 + 0.5, h + 22], [q1 + 1.5, h + 22], [q1 + 1.5, h + 26], [q1 + 0.5, h + 26]], cx, g0 - 30, cz, 2, 4, g0, b1, b2); }
  }
  // ── Cuerpo de la corona: tambor bajo, cúpula de hielo y óculo ──
  const HT = 150, HD = 230;
  torno([[RC * 0.98, -60], [RC * 1.0, 0], [RC * 1.0, HT * 0.55], [RC * 0.96, HT * 0.62], [RC * 0.93, HT]], cx, y0, cz, 72, 0, y0);
  torno([[RC * 1.004, HT * 0.4], [RC * 1.004, HT * 0.43]], cx, y0, cz, 72, 4, y0 + HT * 0.4);   // línea de luz del tambor
  torno([[RC * 1.004, HT * 0.18], [RC * 1.004, HT * 0.195]], cx, y0, cz, 72, 1, y0 + HT * 0.18);
  { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * Math.PI / 2; p.push([RC * 0.93 * Math.cos(a) * (1 - 0.0 * t), HT + HD * Math.sin(a)]); } p[p.length - 1][0] = RC * 0.12; torno(p, cx, y0, cz, 72, 5, y0 + HT); }
  torno([[RC * 0.12, HT + HD - 4], [RC * 0.15, HT + HD + 10], [RC * 0.15, HT + HD + 16], [RC * 0.105, HT + HD + 16]], cx, y0, cz, 32, 0, y0 + HT + HD);   // óculo
  torno([[RC * 0.152, HT + HD + 11], [RC * 0.152, HT + HD + 14]], cx, y0, cz, 32, 2, y0 + HT + HD);
  caja(cx, y0 + HT + HD - 20, y0 + HT + HD + 520, cz, 18, 18, 0, y0 + HT + HD); caja(cx, y0 + HT + HD + 520, y0 + HT + HD + 600, cz, 6, 6, 0, y0 + HT + HD + 400);
  caja(cx, y0 + HT + HD + 600, y0 + HT + HD + 616, cz, 12, 12, 0, 0, 3);
  for (const k of [0.3, 0.55]) torno([[12, HT + HD + 520 * k], [44 - 30 * k, HT + HD + 520 * k + 6], [44 - 30 * k, HT + HD + 520 * k + 18], [12, HT + HD + 520 * k + 22]], cx, y0, cz, 16, 0, y0 + HT + HD);

  // casco inferior: una peonza que asoma bajo el voladizo y se clava en la pared (en la meseta queda enterrada)
  torno([[RC * 1.0, -58], [RC * 0.97, -130], [RC * 0.86, -230], [RC * 0.66, -350], [RC * 0.42, -450], [RC * 0.2, -520], [RC * 0.06, -560]], cx, y0, cz, 72, 0, y0 - 560);
  for (const [q, h, t] of [[0.985, -95, 4], [0.92, -185, 1], [0.78, -290, 4], [0.55, -400, 2]]) torno([[RC * q + 3, h], [RC * q + 3, h + 4]], cx, y0, cz, 72, t, y0 + h);
  // ── Nervios de la corona: hojas que arrancan del tambor, se abren hacia fuera y se recogen en la punta ──
  const NR = 24, punta = [];
  for (let k = 0; k < NR; k++) {
    const a = k / NR * TAU + 0.07, alto = (k % 2 ? 0.74 : 1) * (HT + HD) * R(0.98, 1.08), pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, q = RC * (1.0 + 0.2 * Math.sin(t * Math.PI * 0.85) - 0.04 * t), [x, z] = P(a, q); pts.push(V(x, y0 - 40 + (alto + 40) * t, z)); }
    hoja(pts, { x: cx, z: cz }, 46, 10, 70, 16, y0);
    const [ex, ez] = P(a, RC * 1.13); punta.push(pts[16]);
    if (k % 2 === 0) for (let i = 2; i < 13; i++) barra(pts[i].clone().add(V((pts[i].x - cx) * 0.055, 0, (pts[i].z - cz) * 0.055)), pts[i + 1].clone().add(V((pts[i + 1].x - cx) * 0.055, 0, (pts[i + 1].z - cz) * 0.055)), 4, 4, k % 6 ? 4 : 2);   // arista de luz
    if (k % 2 === 0) caja(pts[16].x, pts[16].y, pts[16].y + 12, pts[16].z, 9, 9, 0, 0, k % 4 ? 1 : 3);
    // raíz: si el nervio nace sobre el vacío, baja por la pared
    if (vacio(ex, ez) && k % 3 === 0) { const fondo = -R(500, 900); let ant = V(pts[0].x, y0 - 40, pts[0].z); for (let y = -150; y >= fondo; y -= 220) { const c = cara(ant.x, ant.z, y); const p = V(c.x + c.nx * 30, y, c.z + c.nz * 30); barra(ant, p, 22, 40, 0, y); ant = p; } }
  }
  // anillo alto que ata las puntas mayores
  for (let k = 0; k < NR; k += 2) barra(punta[k], punta[(k + 2) % NR], 10, 10, 0, y0 + HT);

  // ── Ciudad colgada: plataformas pegadas a la pared, cada vez más cortas al bajar ──
  const niveles = [-330, -560, -720, -900, -1110, -1350, -1630, -1950, -2310];
  niveles.forEach((y, j) => {
    const arco = 1.25 * (1 - j / 11), n = Math.ceil(arco * RC * 1.35 / 230);
    for (let i = 0; i < n; i++) {
      if (r() < 0.12 + j * 0.03) continue;
      const a = aV - arco / 2 + (i + R(0, 0.25)) / n * arco, [px, pz] = P(a, RC * 1.35), c1 = cara(px, pz, y), d = R(70, 160) * (1 - j / 14), l = R(150, 300) * (1 - j / 16), h = R(34, 70) + (r() < 0.25 ? R(50, 130) : 0);
      const ry = -Math.atan2(c1.nz, c1.nx) + Math.PI / 2, ox = c1.x + c1.nx * (d / 2 - 50), oz = c1.z + c1.nz * (d / 2 - 50);
      caja(ox, y - h, y, oz, l, d + 100, ry, y - h);
      if (r() < 0.6) caja(ox + c1.nx * 10, y, y + R(16, 50), oz + c1.nz * 10, l * R(0.4, 0.8), d * 0.6 + 100, ry, y);
      if (r() < 0.75) barra(V(ox + c1.nx * (d / 2 + 52) - c1.nz * l * 0.45, y - 6, oz + c1.nz * (d / 2 + 52) + c1.nx * l * 0.45), V(ox + c1.nx * (d / 2 + 52) + c1.nz * l * 0.45, y - 6, oz + c1.nz * (d / 2 + 52) - c1.nx * l * 0.45), 5, 6, j % 3 === 0 ? 1 : 4);
      if (r() < 0.45) { const bajo = y - h - R(60, 160); barra(V(ox + c1.nx * (d / 2 + 40), y - h, oz + c1.nz * (d / 2 + 40)), V(c1.x - c1.nx * 10, bajo, c1.z - c1.nz * 10), 12, 12, 0, bajo); }   // jabalcón a la roca
    }
  });
  { const c = cara(...P(aV, RC * 0.2), -600); const top = V(cx + Math.cos(aV) * RC * 0.06, y0 - 540, cz + Math.sin(aV) * RC * 0.06); let ant = top; for (let y = -700; y >= -2500; y -= 300) { const q = cara(ant.x, ant.z, y), p = V(q.x + q.nx * 70, y, q.z + q.nz * 70); barra(ant, p, 60 - (y + 700) / -90, 60, 0, y); ant = p; } void c; }
  // ascensores: dos fustes a lo largo de la pared hasta el fondo, con cabinas encendidas
  for (const da of [-0.22, 0.18]) { const [px, pz] = P(aV + da, RC * 1.6); let ant = null; for (let y = 40; y >= FLOOR + 40; y -= 260) { const c = cara(px, pz, y), p = V(c.x + c.nx * 24, y, c.z + c.nz * 24); if (ant) { barra(ant, p, 22, 22, 0, y); barra(ant.clone().lerp(p, 0.1), ant.clone().lerp(p, 0.5), 7, 26, r() < 0.5 ? 2 : 1); } ant = p; } caja(ant.x, FLOOR - 20, FLOOR + 120, ant.z, 120, 120, 0, FLOOR); caja(ant.x, FLOOR + 120, FLOOR + 128, ant.z, 40, 40, 0, 0, 1); }
  // fondo del corte: un puesto pequeño y sus luces
  { const c = cara(...P(aV, RC * 1.6), FLOOR + 80); for (let k = 0; k < 26; k++) { const q = R(80, 700), b = aV + R(-0.9, 0.9), x = c.x + c.nx * q + Math.cos(b) * R(-200, 200), z = c.z + c.nz * q + Math.sin(b) * R(-200, 200), w = R(30, 90); caja(x, FLOOR - 40, FLOOR + R(20, 90), z, w, w * R(0.6, 1.5), b, FLOOR); } }

  // ── Calzada de luz hasta la pista ──
  { const t = cerca(cx, cz), dx = t.x - cx, dz = t.z - cz, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl, a0 = RC * 1.05, a1 = dl - 160; let ant = null;
    for (let s = a0; s <= a1; s += 45) { const x = cx + ux * s, z = cz + uz * s; if (vacio(x, z)) { ant = null; continue; } const y = piso(x, z) + 6, p = V(x, y, z); if (ant) { barra(ant, p, 26, 6, 0, y - 10); for (const sd of [-1, 1]) barra(ant.clone().add(V(-uz * 14 * sd, 4, ux * 14 * sd)), p.clone().add(V(-uz * 14 * sd, 4, ux * 14 * sd)), 2.5, 2.5, 4); } if (Math.round(s / 45) % 6 === 0) for (const sd of [-1, 1]) { caja(x - uz * 22 * sd, y - 10, y + 28, z + ux * 22 * sd, 3, 3, 0, y); caja(x - uz * 22 * sd, y + 28, y + 32, z + ux * 22 * sd, 5, 5, 0, 0, 2); } ant = p; }
  }
  // ── Torres de amarre en el zócalo (pocas, altas) ──
  for (let k = 0; k < 7; k++) { const a = aV + Math.PI + (k - 3) * 0.42 + R(-0.05, 0.05), [x, z] = P(a, RC * 1.31); const g = suelo(x, z); if (g === null) continue; const h = R(110, 220); caja(x, g - 20, g + h, z, 26, 26, -a, g); caja(x, g + h, g + h + 50, z, 9, 9, -a, g + h); caja(x, g + h + 50, g + h + 58, z, 10, 10, 0, 0, 3); }

  const geo = mergeGeometries(L, false); L.forEach((q) => q.dispose()); geo.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { uT, uC: { value: new THREE.Vector4(cx, y0, cz, RC) } }, vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aF; varying vec3 vW, vN, vF; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vF = aF; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}` });
  registerAtmos(m, () => `#include <common>\n#include <logdepthbuf_pars_fragment>
    varying vec3 vW, vN, vF; uniform float uT; uniform vec4 uC; ${atmosGLSL()}
    float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(oh(i), oh(i+vec2(1,0)), f.x), mix(oh(i+vec2(0,1)), oh(i+vec2(1,1)), f.x), f.y); }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 ray = vW - cameraPosition; float d = length(ray); ray /= d; float a = fogAmount(cameraPosition, ray, d, 0.00002); vec3 c;
      vec3 n = normalize(vN); if (dot(n, ray) > 0.0) n = -n; float fw = max(length(fwidth(vW.xz)), fwidth(vW.y)), sol = max(0.0, dot(n, SUN_DIR)), lej = smoothstep(2500.0, 9000.0, d);
      if (vF.z > 4.5) {   // cúpula: paneles de hielo oscuros, costillas, franjas de habitaciones y reflejo frío
        vec3 q = vW - uC.xyz; float az = atan(q.z, q.x) * 64.0 / 3.14159, el = q.y / 16.0; vec2 g = vec2(az, el), f = abs(fract(g) - 0.5); float ln = max(1.0 - smoothstep(0.035, 0.035 + fwidth(g.x) * 1.3, 0.5 - f.x), 1.0 - smoothstep(0.05, 0.05 + fwidth(g.y) * 1.3, 0.5 - f.y));
        float pn = oh(floor(g)), hab = step(0.55, on(vec2(floor(az) * 0.21, floor(el) * 0.45))) * step(0.42, pn) * (1.0 - ln) * (1.0 - smoothstep(0.08, 0.14 + fwidth(g.y), abs(fract(g.y) - 0.3)));
        c = mix(vec3(0.03, 0.05, 0.07), vec3(0.06, 0.09, 0.12), pn) + vec3(0.35, 0.55, 0.7) * pow(max(0.0, dot(reflect(ray, n), SUN_DIR)), 24.0) * 0.6;
        c = mix(c, vec3(0.012, 0.014, 0.018), ln * 0.85);
        c += mix(vec3(1.0, 0.62, 0.3), vec3(0.6, 0.85, 1.0), step(0.7, oh(floor(g) + 3.0))) * hab * 1.1 * (0.6 + 0.4 * on(g * 0.5 + uT * 0.05));
        c += vec3(0.25, 0.7, 1.0) * ln * step(0.92, oh(vec2(floor(az), 7.0))) * 0.9;
      } else if (vF.z > 0.5) { float w = 1.0 - lej * 0.5; c = vF.z < 1.5 ? vec3(2.7, 1.35, 0.45) : vF.z < 2.5 ? vec3(2.1, 2.4, 2.7) : vF.z < 3.5 ? vec3(3.2, 0.25, 0.1) * (0.5 + 0.5 * sin(uT * 1.6 + vF.y * 40.0)) : vec3(0.45, 1.5, 2.1) * (0.6 + 0.4 * sin(uT * 0.8 - vW.y * 0.01 + vF.y * 9.0)); c *= w; a *= 0.6; }
      else {
        float te = smoothstep(0.6, 0.9, n.y), u = dot(vW.xz, normalize(vec2(-n.z, n.x) + 1e-4)), det = clamp(1.4 - fw / 18.0, 0.0, 1.0) * step(0.1, vF.y);   // los nervios (semilla < 0,1) van lisos
        float pan = oh(floor(vec2(u / 60.0, vW.y / 34.0)) + vF.y * 9.0), pl = smoothstep(0.66, 0.82, fract(vW.y / 17.0)), co = smoothstep(0.72, 0.84, fract(u / 23.0));
        c = mix(vec3(0.022, 0.026, 0.034), vec3(0.05, 0.056, 0.068), vF.y * 0.7 + 0.3 * pan) * (1.0 - det * (0.36 * pl + 0.25 * co));
        c *= 0.7 + 1.1 * sol; if (vF.y < 0.1) c += vec3(0.25, 0.35, 0.45) * pow(max(0.0, dot(reflect(ray, n), SUN_DIR)), 12.0) * 0.5; c = mix(c, vec3(0.1, 0.12, 0.14) * (0.6 + 0.6 * sol), te * 0.7);
        vec2 q = vec2(u / 21.0, vW.y / 15.0), ce = floor(q), f = (fract(q) - 0.5) * vec2(21.0, 15.0); float rw = max(4.0, fw * 0.6), ba = smoothstep(0.5, 0.7, on(vec2(u / 180.0 + vF.y * 5.0, vW.y / 140.0)));
        float on1 = step(1.0 - 0.3 * ba - 0.01, oh(ce + vF.y * 17.0)) * (1.0 - te);
        c += mix(vec3(0.8, 0.92, 1.0), vec3(1.0, 0.6, 0.24), step(0.7, oh(ce + 7.0))) * on1 * (1.0 - smoothstep(rw * 0.55, rw, max(abs(f.x) * 0.62, abs(f.y)))) * 1.6 * pow(min(1.0, 5.0 / rw), 1.5) * step(0.2, vF.y);
      }
      c = mix(c, skyColor(ray), min(0.45, a * 0.6));
      gl_FragColor = vec4(c, 1.0);
    }`);
  const me = new THREE.Mesh(geo, m); me.name = 'MIRANDA | corona'; me.userData.noChunk = true; me.frustumCulled = false; world.add(me); own.push(geo, m);
  console.info(`[SRS] MIRANDA: corona en (${cx.toFixed(0)}, ${y0.toFixed(0)}, ${cz.toFixed(0)}) · ${Math.round(geo.attributes.position.count / 3000)}k triángulos · ${(performance.now() - T0).toFixed(0)} ms`);
  return { x: cx, y: y0, z: cz, R: RC };
}
