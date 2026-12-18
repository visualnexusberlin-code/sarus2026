// NUEVA ITAKA · la isla habitada por debajo (dic. 2026, Dear). Sustituye a las agujas genéricas que colgaban en negro bajo
// la isla: una ciudad en terrazas anulares abrazada al cono de roca, con una aguja invertida y su baliza, dos muelles con
// naves amarradas, cascadas que caen del borde y se deshacen en niebla en el vacío, y un collar de luces en el canto.
// Una malla para lo construido. aF = (pie, semilla, tipo): 0 cuerpo · 1 ámbar · 2 blanco frío · 3 rojo intermitente · 4 cian.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmosGLSL, registerAtmos } from './atmosphere.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

export function buildPuerto({ world, own, c, R, cono, ground, uT, earthDir }) {
  const T0 = performance.now(), L = []; let a0 = 5113; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, Rn = (a, b) => a + (b - a) * r();
  const put = (g, tipo = 0, sem = r()) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); if (!h.attributes.normal) h.computeVertexNormals(); const n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3 + 1] = sem; f[i * 3 + 2] = tipo; } h.setAttribute('aF', new THREE.BufferAttribute(f, 3)); L.push(h); };
  const m4 = new THREE.Matrix4(), barra = (a, b, w, h, tipo = 0, sem = r()) => { const d = b.clone().sub(a), l = d.length(); if (l < 0.5) return; d.divideScalar(l); const s = Math.abs(d.y) > 0.97 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), g = new THREE.BoxGeometry(w, h, l); g.applyMatrix4(m4.makeBasis(x, y, d).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); put(g, tipo, sem); };
  const torno = (perfil, p, n, tipo, sem = r(), a1 = 0, a2 = TAU, eje = V(0, 1, 0)) => { const g = new THREE.LatheGeometry(perfil.map(([q, h]) => new THREE.Vector2(Math.max(0.01, q), h)), n, Math.PI / 2 - a2, a2 - a1); /* ángulos como atan2(z, x) */ g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), eje)); g.translate(p.x, p.y, p.z); put(g, tipo, sem); };

  // ── Terrazas anulares abrazadas al cono, partidas en tramos, con franjas de ventanas y canto de luz ──
  const niveles = [[260, 70, 0.9], [520, 90, 0.85], [820, 110, 0.8], [1140, 120, 0.7], [1480, 110, 0.6], [1800, 90, 0.5], [2120, 70, 0.4]];
  for (const [dy, h, frac] of niveles) {
    const q0 = cono(dy), n = Math.max(6, Math.round(q0 / 90));
    for (let i = 0; i < n; i++) {
      if (r() > frac + 0.15) continue;
      const b1 = i / n * TAU + Rn(0, 0.04), b2 = (i + Rn(0.55, 0.92)) / n * TAU, q = Math.min(cono(dy, b1), cono(dy, (b1 + b2) / 2), cono(dy, b2)), out = Rn(40, 110), y = c.y - dy;
      torno([[q - 30, -h], [q + out * 0.7, -h], [q + out, -h * 0.45], [q + out, 0], [q + out * 0.55, h * 0.18], [q - 30, h * 0.2]], V(c.x, y, c.z), Math.max(3, Math.round((b2 - b1) * q / 40)), 0, Rn(0.3, 1), b1, b2);
      if (r() < 0.75) torno([[q + out + 0.8, -h * 0.2], [q + out + 0.8, -h * 0.17]], V(c.x, y, c.z), Math.max(3, Math.round((b2 - b1) * q / 40)), dy % 2 ? 1 : 4, 0, b1, b2);
      // montantes en la cara: ritmo vertical que rompe el canto liso
      const nf = Math.floor((b2 - b1) * (q + out) / 34);
      for (let j = 1; j < nf; j++) { const a = b1 + (b2 - b1) * j / nf, ca = Math.cos(a), sa = Math.sin(a), rr = q + out + 2; barra(V(c.x + ca * rr, y - h * 0.45, c.z + sa * rr), V(c.x + ca * rr, y + 2, c.z + sa * rr), 3, 5, 0, 0.1); }
      // bloques colgados bajo la losa: pisos que cuelgan hacia el vacío, cada uno con su luz de fondo
      const nb = Math.floor((b2 - b1) * q / 150);
      for (let j = 0; j < nb; j++) {
        if (r() > 0.55) continue;
        const a = b1 + (b2 - b1) * (j + Rn(0.2, 0.8)) / nb, hb = Rn(40, 70 + 140 * frac), wb = Rn(22, 44), db = Rn(18, 34), rr = q + Rn(0.25, 0.6) * out;
        const g = new THREE.BoxGeometry(wb, hb, db); g.rotateY(-a - Math.PI / 2); g.translate(c.x + Math.cos(a) * rr, y - h - hb / 2 + 4, c.z + Math.sin(a) * rr); put(g, 0, Rn(0.3, 1));
        const g2 = new THREE.BoxGeometry(wb * 0.5, 2, db * 0.5); g2.rotateY(-a - Math.PI / 2); g2.translate(c.x + Math.cos(a) * rr, y - h - hb + 3, c.z + Math.sin(a) * rr); put(g2, r() < 0.7 ? 1 : 2, 0);
      }
    }
  }
  // aguja invertida bajo la punta del cono, con discos y baliza
  { const top = c.y - 2380, H = 1300; const p = []; for (let i = 0; i <= 20; i++) { const t = i / 20; p.push([10 + 46 * Math.pow(1 - t, 1.4) + (Math.abs(t - 0.3) < 0.03 ? 40 : 0), -H * t]); }
    torno(p.reverse(), V(c.x, top, c.z), 20, 0, 0.7);
    for (const [t, rad] of [[0.12, 190], [0.3, 140], [0.52, 90]]) { const y = top - H * t; torno([[30, -14], [rad, -4], [rad + 4, 0], [rad, 6], [34, 10]], V(c.x, y, c.z), 40, 0, 0.8); torno([[rad + 4.5, -1.5], [rad + 4.5, 1.5]], V(c.x, y, c.z), 40, 1); }
    barra(V(c.x, top - H, c.z), V(c.x, top - H - 160, c.z), 6, 6); barra(V(c.x, top - H - 160, c.z), V(c.x, top - H - 176, c.z), 12, 12, 3); }
  // muelles: brazos desde las terrazas altas hacia fuera, con naves amarradas
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU + 0.6, dy = 520, q = cono(dy), d = V(Math.cos(a), 0, Math.sin(a)), o = V(c.x, c.y - dy, c.z).addScaledVector(d, q + 60), e = o.clone().addScaledVector(d, 420);
    barra(o, e, 22, 16); barra(o.clone().add(V(0, -9, 0)), e.clone().add(V(0, -9, 0)), 3, 3, 4);
    for (const sd of [-1, 1]) { const sn = e.clone().addScaledVector(V(-d.z, 0, d.x), sd * 70).addScaledVector(d, -120).add(V(0, -30, 0)); torno([[0.1, -110], [18, -80], [26, 0], [16, 80], [0.1, 110]], sn, 12, 0, 0.3, 0, TAU, d); torno([[26.5, -3], [26.5, 3]], sn, 12, 2, 0, 0, TAU, d); barra(sn, sn.clone().addScaledVector(V(-d.z, 0, d.x), -sd * 50), 6, 6); }
    barra(e, e.clone().add(V(0, 40, 0)), 5, 5); barra(e.clone().add(V(0, 40, 0)), e.clone().add(V(0, 48, 0)), 9, 9, 3);
  }
  // collar del canto: luces cada 40 m y una línea cian corrida bajo el borde
  { const n = Math.round(TAU * R / 40); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = c.x + Math.cos(a) * (R + 2), z = c.z + Math.sin(a) * (R + 2), y = ground(c.x + Math.cos(a) * (R - 40), c.z + Math.sin(a) * (R - 40)) - 34; barra(V(x, y, z), V(x, y + 5, z), 4, 4, i % 6 ? 2 : 1); }
    torno([[R + 28, -98], [R + 28, -94]], V(c.x, c.y, c.z), 200, 4, 0); }

  const geo = mergeGeometries(L, false); L.forEach((q) => q.dispose()); geo.computeBoundingSphere();
  const m = matBajos(uT, earthDir);
  const me = new THREE.Mesh(geo, m); me.name = 'ITAKA | bajos'; me.userData.noChunk = true; me.frustumCulled = false; world.add(me); own.push(geo, m);

  // ── Cascadas: cinta que sale del borde, se curva y cae; la textura corre hacia abajo y se deshace en niebla ──
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>
      uniform float uT; varying vec2 vU;
      float ch(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(ch(i), ch(i+vec2(1,0)), f.x), mix(ch(i+vec2(0,1)), ch(i+vec2(1,1)), f.x), f.y); }
      void main(){
        #include <logdepthbuf_fragment>
        float sd = floor(vU.x), lx = vU.x - sd, v = vU.y, x = lx * 2.0 - 1.0;
        float strk = cn(vec2(lx * 38.0 + sd * 7.0, v * 6.0 - uT * 1.6)) * 0.6 + cn(vec2(lx * 90.0, v * 14.0 - uT * 3.1)) * 0.4;
        // el chorro se abre en hebras al caer: ya no es una lámina uniforme
        float hebra = smoothstep(0.3, 0.62, cn(vec2(lx * 4.5 + sd * 13.0 + v * 1.3, v * 2.2 - uT * 0.12)));
        float rasgo = mix(1.0, hebra, smoothstep(0.04, 0.35, v));
        float edge = 1.0 - smoothstep(0.45 + 0.3 * v - 0.25 * cn(vec2(v * 9.0 + sd, uT * 0.3)), 1.0, abs(x)), body = smoothstep(0.0, 0.03, v) * (1.0 - smoothstep(0.5, 0.95, v));
        float mist = smoothstep(0.35, 0.9, v) * cn(vec2(lx * 6.0 + uT * 0.05 + sd, v * 3.0 - uT * 0.25));
        float a = edge * (body * rasgo * (0.2 + 0.8 * strk) * 0.34 + mist * 0.3 * (1.0 - smoothstep(0.85, 1.0, v)));
        gl_FragColor = vec4(vec3(0.72, 0.86, 1.0) * a, 1.0);
      }` });
  own.push(cm);
  const cascadas = [];
  for (let k = 0; k < 7; k++) {
    const mayor = k < 5, a = (mayor ? k / 5 * TAU + 0.35 : k * 2.1 + 1.1) + Rn(-0.15, 0.15), d = V(Math.cos(a), 0, Math.sin(a)), w0 = mayor ? Rn(40, 80) : Rn(14, 24), lip = V(c.x, 0, c.z).addScaledVector(d, R - 6); lip.y = ground(lip.x, lip.z) - 2;
    const pos = [], uv = [], idx = [], NS = 48, side = V(-d.z, 0, d.x), sw = Rn(260, 480) * (r() < 0.5 ? -1 : 1), f1 = Rn(1.6, 3.2), ph = Rn(0, 6), alto = mayor ? 1900 : 1300;
    for (let i = 0; i <= NS; i++) { const t = i / NS, fall = alto * (t * t * 0.25 + t * 0.75), out = 20 + 240 * (1 - Math.pow(1 - t, 2.2)), w = w0 * (1 + 3.2 * t) * (0.8 + 0.25 * Math.sin(t * 7 + ph));
      const p = lip.clone().addScaledVector(d, out + 140 * t * Math.sin(t * 2.3 + ph * 1.7)).addScaledVector(side, sw * t * Math.sin(t * f1 + ph)).add(V(0, -fall, 0));
      for (const sd of [-1, 1]) { const q = p.clone().addScaledVector(side, sd * w / 2); pos.push(q.x, q.y, q.z); uv.push(k * 2 + (sd > 0 ? 0.999 : 0.001), t); } }
    for (let i = 0; i < NS; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const cmesh = new THREE.Mesh(g, cm); cmesh.renderOrder = 5; cmesh.frustumCulled = false; world.add(cmesh); own.push(g); cascadas.push(a);
  }
  console.info(`[SRS] NUEVA ITAKA: bajos habitados · ${Math.round(geo.attributes.position.count / 3000)}k triángulos · cascadas ${cascadas.length} · ${(performance.now() - T0).toFixed(0)} ms`);
  return { cascadas };
}

// material de lo construido (bajos y sede): cuerpo oscuro con paneles, franjas de ventanas legibles de lejos, luces por tipo
function matBajos(uT, earthDir) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { uT }, vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aF; varying vec3 vW, vN, vF; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vF = aF; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}` });
  registerAtmos(m, () => `#include <common>\n#include <logdepthbuf_pars_fragment>
    varying vec3 vW, vN, vF; uniform float uT; ${atmosGLSL()}
    float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(oh(i), oh(i+vec2(1,0)), f.x), mix(oh(i+vec2(0,1)), oh(i+vec2(1,1)), f.x), f.y); }
    float zonaB(vec2 p, float s){ return smoothstep(0.4, 0.7, on(vec2(p.x / 140.0 + s * 5.0, p.y / 60.0))); }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 ray = vW - cameraPosition; float d = length(ray); ray /= d; float a = fogAmount(cameraPosition, ray, d, 0.00002); vec3 c;
      vec3 n = normalize(vN); if (dot(n, ray) > 0.0) n = -n;
      if (vF.z > 0.5) { c = vF.z < 1.5 ? vec3(2.8, 1.4, 0.5) : vF.z < 2.5 ? vec3(2.3, 2.5, 2.8) : vF.z < 3.5 ? vec3(3.2, 0.25, 0.1) * (0.4 + 0.6 * step(0.0, sin(uT * 2.2 + vF.y * 40.0 + vW.x * 0.01))) : vec3(0.4, 1.6, 2.3) * (0.7 + 0.3 * sin(uT * 0.9 + vW.y * 0.01)); a *= 0.5; }
      else {
        float fw = max(length(fwidth(vW.xz)), fwidth(vW.y)), u = dot(vW.xz, normalize(vec2(-n.z, n.x) + 1e-4)), det = clamp(1.4 - fw / 14.0, 0.0, 1.0);
        float pan = oh(floor(vec2(u / 40.0, vW.y / 22.0)) + vF.y * 9.0), pl = smoothstep(0.7, 0.84, fract(vW.y / 11.0));
        float sol = max(0.0, dot(n, SUN_DIR)), tierra = max(0.0, dot(n, vec3(${earthDir.x.toFixed(3)}, ${earthDir.y.toFixed(3)}, ${earthDir.z.toFixed(3)})));
        c = mix(vec3(0.05, 0.055, 0.065), vec3(0.11, 0.12, 0.14), pan * 0.7 + 0.3 * vF.y) * (1.0 - 0.3 * det * pl);
        c *= 0.45 + 0.8 * sol; c += vec3(0.04, 0.07, 0.12) * tierra;           // luz azul de la Tierra por debajo
        // franjas de ventanas por planta (9 m), a trozos: de lejos se leen como pisos habitados, no como cápsulas lisas
        float fy = fract(vW.y / 9.0), bw = clamp(fwidth(vW.y / 9.0), 0.001, 0.5), tr = clamp(fwidth(u / 15.0), 0.001, 0.5);
        float banda = (smoothstep(0.38 - bw, 0.38 + bw, fy) - smoothstep(0.62 - bw, 0.62 + bw, fy)) * (1.0 - smoothstep(0.55, 0.8, abs(n.y)));
        float tramo = mix(step(0.42 - 0.3 * zonaB(vec2(u, vW.y), vF.y), oh(vec2(floor(u / 15.0), floor(vW.y / 9.0)) + vF.y * 31.0)), 0.55, smoothstep(0.15, 0.5, tr));
        c += mix(vec3(1.0, 0.7, 0.4), vec3(0.7, 0.85, 1.0), step(0.7, oh(vec2(floor(u / 60.0), floor(vW.y / 27.0)) + 3.0))) * banda * tramo * 0.75 * step(0.2, vF.y);
        vec2 q = vec2(u / 7.0, vW.y / 6.0), ce = floor(q), f = fract(q) - 0.5; float rw = max(1.0, fw / 7.0);
        float zona = smoothstep(0.45, 0.65, on(vec2(u / 160.0 + vF.y * 7.0, vW.y / 90.0)));
        float on1 = step(1.0 - 0.5 * zona - 0.02, oh(ce + vF.y * 17.0)) * (1.0 - smoothstep(0.6, 0.9, abs(n.y)));
        c += mix(vec3(1.0, 0.68, 0.34), vec3(0.75, 0.88, 1.0), step(0.75, oh(ce + 5.0))) * on1 * (1.0 - smoothstep(0.22, 0.34, abs(f.x))) * (1.0 - smoothstep(0.16, 0.28, abs(f.y))) * 1.7 * clamp(1.4 / rw, 0.15, 1.0) * step(0.2, vF.y);
      }
      c = mix(c, skyColor(ray), min(0.6, a));
      gl_FragColor = vec4(c, 1.0);
    }`);
  return m;
}

// ── Superficie (solo ?ciudad2): el faro de la sede junto a la salida y el paseo del borde con miradores ──
// Faro: fuste afilado de 190 m con corona de luz y un pabellón anular a sus pies. Paseo: barandilla baja, farolas cada 60 m
// y miradores de vidrio volados sobre el canto. Todo respeta la pista (libre) y deja sitio apuntado para que no crezca bosque.
export function buildSede({ world, own, c, R, ground, track, libre, spots, uT }) {
  const L = []; let a0 = 917; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; };
  const put = (g, tipo = 0, sem = r()) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); if (!h.attributes.normal) h.computeVertexNormals(); const n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3 + 1] = sem; f[i * 3 + 2] = tipo; } h.setAttribute('aF', new THREE.BufferAttribute(f, 3)); L.push(h); };
  const m4 = new THREE.Matrix4(), barra = (a, b, w, h, tipo = 0, sem = r()) => { const d = b.clone().sub(a), l = d.length(); if (l < 0.5) return; d.divideScalar(l); const s = Math.abs(d.y) > 0.97 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), g = new THREE.BoxGeometry(w, h, l); g.applyMatrix4(m4.makeBasis(x, y, d).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); put(g, tipo, sem); };
  const torno = (perfil, p, n, tipo, sem = r()) => { const g = new THREE.LatheGeometry(perfil.map(([q, h]) => new THREE.Vector2(Math.max(0.01, q), h)), n); g.translate(p.x, p.y, p.z); put(g, tipo, sem); };
  let faro = null;
  // faro de la sede: el primer sitio libre a un lado de la recta de salida
  { const F = track.frame();
    busca: for (const off of [330, 400, 470]) for (let s = -200; s <= 420; s += 40) for (const sd of [-1, 1]) {
      track.sample((s + track.length) % track.length, F); const x = F.pos.x + F.right.x * sd * off, z = F.pos.z + F.right.z * sd * off;
      if (Math.hypot(x - c.x, z - c.z) > R - 300 || !libre(x, z, 78)) continue;
      faro = V(x, ground(x, z) - 1, z); break busca; } }
  if (faro) {
    const H = 190, p = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; p.push([7 + 11 * Math.pow(1 - t, 1.6) + (t < 0.05 ? 6 : 0), H * t]); }
    torno(p, faro, 16, 0, 0.1);
    torno([[8, -6], [30, -2], [36, 2], [33, 7], [9, 10]], V(faro.x, faro.y + H - 22, faro.z), 40, 0, 0.6);       // corona
    torno([[36.5, 1], [36.5, 3.5]], V(faro.x, faro.y + H - 22, faro.z), 40, 4, 0);
    torno([[8.6, 0], [8.6, 26]], V(faro.x, faro.y + H, faro.z), 12, 0, 0.2); barra(V(faro.x, faro.y + H + 26, faro.z), V(faro.x, faro.y + H + 30, faro.z), 5, 5, 3);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; barra(V(faro.x + Math.cos(a) * 12.4, faro.y + 14, faro.z + Math.sin(a) * 12.4), V(faro.x + Math.cos(a) * 8.2, faro.y + H - 28, faro.z + Math.sin(a) * 8.2), 0.9, 0.9, 4, 0); }   // costuras de luz
    // pabellón anular: zócalo, planta de vidrio y alero
    torno([[46, 0], [70, 0], [72, 3], [72, 11], [76, 13.5], [76, 15], [44, 15], [44, 11], [46, 3]], faro, 64, 0, 0.9);
    torno([[76.3, 13.6], [76.3, 14.6]], faro, 64, 1, 0);
    spots.push([faro.x, faro.z, 80]);
  }
  // paseo del borde: barandilla a trozos, farolas y miradores volados
  let farolas = 0, miradores = 0;
  { const rp = R - 120, n = Math.round(TAU * rp / 30); let prev = null;
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, x = c.x + Math.cos(a) * rp, z = c.z + Math.sin(a) * rp, y = ground(x, z), ok = libre(x, z, 10), pt = V(x, y + 1.1, z);
      if (ok && prev) { barra(prev, pt, 0.35, 0.35, 0, 0.1); barra(prev.clone().add(V(0, -0.85, 0)), pt.clone().add(V(0, -0.85, 0)), 0.7, 0.4, 4, 0); }
      if (ok && i % 2 === 0) { barra(V(x, y - 1, z), V(x, y + 11, z), 0.6, 0.6, 0, 0.1); barra(V(x, y + 11, z), V(x, y + 12.6, z), 3.2, 3.2, 1, 0); farolas++; }
      prev = ok ? pt : null;
    }
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * TAU + 0.21, rr = R - 70, x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr;
      if (!libre(x, z, 40)) continue; const y = ground(x, z) + 1;
      torno([[0.1, -10], [20, -6], [32, 0], [32, 1.2], [0.1, 1.2]], V(x, y, z), 28, 0, 0.15);           // losa volada
      torno([[22, 1.2], [22, 7.5], [26, 8.2], [26, 9.2], [0.1, 9.2]], V(x, y, z), 28, 0, 0.85);      // sala de vidrio
      torno([[32.2, 0.2], [32.2, 1]], V(x, y, z), 28, 4, 0);
      spots.push([x, z, 36]); miradores++;
    }
  }

  if (!L.length) return null;
  const geo = mergeGeometries(L, false); L.forEach((q) => q.dispose()); geo.computeBoundingSphere();
  const m = matBajos(uT, V(0, -1, 0)), me = new THREE.Mesh(geo, m); me.name = 'ITAKA | sede y borde'; me.frustumCulled = false; world.add(me); own.push(geo, m);
  console.info(`[SRS] NUEVA ITAKA: faro de la sede ${faro ? 'sí' : 'no'} · ${farolas} farolas · ${miradores} miradores · ${Math.round(geo.attributes.position.count / 3000)}k triángulos`);
  return { faro };
}
