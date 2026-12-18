// CASSINI · el astillero de la división (dic. 2026, Dear): sustituye a las agujas genéricas del horizonte. Tres piezas
// alrededor de la pista, a 3–5 km: un gran dique anular, de canto sobre el plano de los anillos, con un casco a medio
// forrar dentro, grúas y luces de soldadura; y dos estaciones-huso ancladas a fragmentos grandes, con discos, brazos de
// atraque y naves amarradas. Acero claro al sol, juntas oscuras, luces ámbar y cian.
// Una sola malla. aF = (pie, semilla, tipo): 0 cuerpo · 1 ámbar · 2 blanco frío · 3 rojo intermitente · 4 cian · 5 chispa de soldadura.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmosGLSL, registerAtmos } from './atmosphere.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

export function buildAstillero({ world, own, centro, rMax, satDir, ringY, lejos, uT, rocas }) {
  const T0 = performance.now(), L = []; let a0 = 7331; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, R = (a, b) => a + (b - a) * r();
  const put = (g, pie, tipo = 0, sem = r()) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); if (!h.attributes.normal) h.computeVertexNormals(); const n = h.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = pie; f[i * 3 + 1] = sem; f[i * 3 + 2] = tipo; } h.setAttribute('aF', new THREE.BufferAttribute(f, 3)); L.push(h); };
  const m4 = new THREE.Matrix4(), barra = (a, b, w, h, tipo = 0, sem = r()) => { const d = b.clone().sub(a), l = d.length(); if (l < 0.5) return; d.divideScalar(l); const s = Math.abs(d.y) > 0.97 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(s, d).normalize(), y = V(0, 0, 0).crossVectors(d, x), g = new THREE.BoxGeometry(w, h, l); g.applyMatrix4(m4.makeBasis(x, y, d).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); put(g, 0, tipo, sem); };
  // pieza de revolución alrededor de un eje cualquiera
  const torno = (perfil, c, eje, n, tipo, sem = r(), a1 = 0, a2 = TAU) => { const g = new THREE.LatheGeometry(perfil.map(([q, h]) => new THREE.Vector2(Math.max(0.01, q), h)), n, a1, a2 - a1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), eje)); g.translate(c.x, c.y, c.z); put(g, 0, tipo, sem); };
  const sitio = (az, dist, dy) => { const d = V(Math.cos(az), 0, Math.sin(az)); const p = centro.clone().addScaledVector(d, rMax + dist); for (let k = 0; k < 8 && lejos(p.x, p.z) < 1500; k++) p.addScaledVector(d, 300); p.y = ringY + dy; return p; };
  const azS = Math.atan2(satDir.z, satDir.x);

  // ── El dique: un anillo de 900 m de canto sobre el plano, con el eje tumbado; dentro, un casco a medio forrar ──
  {
    const c = sitio(azS + 2.2, 1500, 620), ej = V(Math.cos(azS + 2.2 + 1.2), 0.18, Math.sin(azS + 2.2 + 1.2)).normalize(), RA = 720, NS = 48;
    const u = V(0, 1, 0).cross(ej).normalize(), w = ej.clone().cross(u).normalize(), at = (a, q, s = 0) => c.clone().addScaledVector(u, Math.cos(a) * q).addScaledVector(w, Math.sin(a) * q).addScaledVector(ej, s);
    for (let i = 0; i < NS; i++) {   // celosía: dos cordones, montantes y diagonales
      const a = i / NS * TAU, b = (i + 1) / NS * TAU;
      for (const s of [-90, 90]) { barra(at(a, RA, s), at(b, RA, s), 24, 30); barra(at(a, RA + 110, s * 0.7), at(b, RA + 110, s * 0.7), 14, 16); }
      if (i % 4 !== 3) { const pl = new THREE.BufferGeometry(), A = at(a, RA + 112, -66), B = at(b, RA + 112, -66), C2 = at(b, RA + 112, 66), D = at(a, RA + 112, 66); pl.setAttribute('position', new THREE.Float32BufferAttribute([A, B, C2, A, C2, D].flatMap((v) => [v.x, v.y, v.z]), 3)); pl.computeVertexNormals(); put(pl, 0, 0, 0.75); }   // forro exterior a paños
      barra(at(a, RA, -90), at(a, RA, 90), 16, 16); barra(at(a, RA, -90), at(a, RA + 110, 63), 9, 9); barra(at(a, RA, 90), at(b, RA + 110, -63), 9, 9);
      if (i % 2 === 0) { barra(at(a, RA - 12, -96), at(b, RA - 12, -96), 6, 6, i % 6 ? 1 : 4); barra(at(a, RA - 12, 96), at(b, RA - 12, 96), 6, 6, i % 6 ? 1 : 4); }
      if (i % 4 === 0) { const p = at(a, RA + 116, 0); barra(p, p.clone().addScaledVector(p.clone().sub(c).normalize(), 26), 12, 12, i % 8 ? 2 : 3); }
      if (i % 6 === 2) { const q = at(a, RA, 0), m = at(a, 220, 0); barra(q, m, 14, 14); barra(m, m.clone().addScaledVector(ej, 60), 8, 8); barra(m.clone().addScaledVector(ej, 60), m.clone().addScaledVector(ej, 60).addScaledVector(c.clone().sub(m).normalize(), 50), 5, 5, 5); }   // brazos de grúa con chispa
    }
    // casco: huso de 760 m a lo largo del eje; la mitad de proa forrada, la de popa solo cuadernas y largueros
    const perfil = []; for (let i = 0; i <= 20; i++) { const t = i / 20; perfil.push([Math.sin(Math.PI * Math.pow(t, 0.85)) * 165 + 12, -570 + 1140 * t]); }
    torno(perfil.filter((p) => p[1] > -20), c, ej, 28, 0, 0.6);
    for (let i = 0; i < 16; i++) { const s = -540 + i * 34, q = Math.sin(Math.PI * Math.pow((s + 570) / 1140, 0.85)) * 165 + 12; torno([[q, s - 3], [q + 4, s - 3], [q + 4, s + 3], [q, s + 3]], c.clone().addScaledVector(ej, 0), ej, 24, 0, 0.05); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; let ant = null; for (let s = -555; s <= 0; s += 50) { const q = Math.sin(Math.PI * Math.pow((s + 570) / 1140, 0.85)) * 165 + 15, p = at(a, q, s); if (ant) barra(ant, p, 5, 5); ant = p; } }
    torno([[0, 560], [60, 520], [90, 480], [0.1, 480]], c, ej, 16, 2, 0.1);   // faro de proa
    for (const s of [-300, 90, 330]) torno([[(Math.sin(Math.PI * Math.pow((s + 570) / 1140, 0.85)) * 165 + 13), s], [(Math.sin(Math.PI * Math.pow((s + 570) / 1140, 0.85)) * 165 + 13), s + 3]], c, ej, 28, s < 0 ? 4 : 1);
    // pie: el dique se apoya en un fragmento grande del anillo
    rocas.push([c.clone().add(V(0, -RA - 300, 0)), 300]);
    barra(at(-Math.PI / 2, RA, -60), c.clone().add(V(0, -RA - 80, 0)), 44, 44); barra(at(-Math.PI / 2, RA, 60), c.clone().add(V(0, -RA - 80, 0)), 44, 44);
  }

  // ── Estaciones-huso ancladas a fragmentos ──
  for (const [az, dist, H] of [[azS - 1.7, 1900, 1250], [azS + 0.9, 2600, 980]]) {
    const b = sitio(az, dist, -60), ax = V(0, 1, 0), top = b.clone().add(V(0, H, 0));
    rocas.push([b.clone().add(V(0, -200, 0)), 320]);
    const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24, q = 28 + 60 * Math.pow(Math.sin(Math.PI * t), 0.6) + (Math.abs(t - 0.62) < 0.04 ? 30 : 0); p.push([q, H * t]); }
    torno(p, b, ax, 20, 0, 0.7);
    for (const [t, rad, h] of [[0.36, 230, 40], [0.62, 360, 52], [0.82, 170, 28]]) {   // discos habitados
      torno([[40, -h * 0.5], [rad, -h * 0.2], [rad + 6, 0], [rad, h * 0.4], [44, h * 0.6]], b.clone().add(V(0, H * t, 0)), ax, 48, 0, 0.8);
      torno([[rad + 6.5, -2], [rad + 6.5, 2]], b.clone().add(V(0, H * t, 0)), ax, 48, t > 0.5 ? 1 : 4);
      // brazos de atraque con naves amarradas
      for (let k = 0; k < (t === 0.62 ? 5 : 3); k++) {
        const a = k / (t === 0.62 ? 5 : 3) * TAU + t * 3, d = V(Math.cos(a), 0, Math.sin(a)), o = b.clone().add(V(0, H * t, 0)), e = o.clone().addScaledVector(d, rad + 110);
        barra(o.clone().addScaledVector(d, rad), e, 10, 8); barra(o.clone().addScaledVector(d, rad).add(V(0, -6, 0)), e.clone().add(V(0, -6, 0)), 2, 2, 4);
        const sn = e.clone().addScaledVector(d, 46).add(V(0, -10, 0)), sd = V(-d.z, 0, d.x);
        torno([[0.1, -55], [10, -40], [14, 0], [9, 40], [0.1, 55]], sn, sd, 10, 0, 0.3); torno([[14.5, -2], [14.5, 2]], sn, sd, 10, 2);
      }
    }
    barra(top, top.clone().add(V(0, 180, 0)), 6, 6); barra(top.clone().add(V(0, 180, 0)), top.clone().add(V(0, 196, 0)), 9, 9, 3);
    for (let i = 0; i < 18; i++) { const y = H * (0.08 + 0.9 * i / 18), q = p[Math.round(i / 18 * 24)][0] + 1; if (i % 3) torno([[q + 1, y], [q + 1, y + 2.4]], b, ax, 20, i % 2 ? 1 : 4); }
  }

  const geo = mergeGeometries(L, false); L.forEach((q) => q.dispose()); geo.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { uT }, vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aF; varying vec3 vW, vN, vF; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vF = aF; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}` });
  registerAtmos(m, () => `#include <common>\n#include <logdepthbuf_pars_fragment>
    varying vec3 vW, vN, vF; uniform float uT; ${atmosGLSL()}
    float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 ray = vW - cameraPosition; float d = length(ray); ray /= d; float a = fogAmount(cameraPosition, ray, d, 0.00002); vec3 c;
      vec3 n = normalize(vN); if (dot(n, ray) > 0.0) n = -n;
      if (vF.z > 0.5) { c = vF.z < 1.5 ? vec3(2.8, 1.45, 0.5) : vF.z < 2.5 ? vec3(2.4, 2.6, 2.9) : vF.z < 3.5 ? vec3(3.3, 0.25, 0.1) * (0.4 + 0.6 * step(0.0, sin(uT * 2.4 + vF.y * 40.0))) : vF.z < 4.5 ? vec3(0.5, 1.7, 2.3) : vec3(3.0, 3.4, 4.0) * step(0.86, fract(sin(floor(uT * 14.0 + vF.y * 99.0)) * 4375.5)); a *= 0.5; }
      else {
        float fw = max(length(fwidth(vW.xz)), fwidth(vW.y)), u = dot(vW.xz, normalize(vec2(-n.z, n.x) + 1e-4)), det = clamp(1.4 - fw / 12.0, 0.0, 1.0) * step(0.1, vF.y);
        float pan = oh(floor(vec2(u / 14.0, vW.y / 9.0)) + vF.y * 7.0), jt = max(smoothstep(0.9, 0.97, fract(u / 14.0)), smoothstep(0.88, 0.96, fract(vW.y / 9.0)));
        vec3 base = mix(vec3(0.27, 0.27, 0.27), vec3(0.52, 0.51, 0.49), pan * 0.6 + 0.2) * mix(0.55, 1.0, vF.y);
        float sol = max(0.0, dot(n, SUN_DIR)), esp = pow(max(0.0, dot(reflect(ray, n), SUN_DIR)), 30.0);
        c = base * (0.06 + 1.05 * sol) * (1.0 - det * 0.5 * jt) + vec3(0.9, 0.88, 0.84) * esp * 0.5;
        vec2 q = vec2(u / 6.0, vW.y / 5.0), ce = floor(q), f = fract(q) - 0.5; float w = (1.0 - smoothstep(0.18, 0.3, abs(f.x))) * (1.0 - smoothstep(0.12, 0.24, abs(f.y)));
        c += vec3(1.0, 0.66, 0.3) * w * step(0.86, oh(ce + vF.y * 13.0)) * step(0.5, vF.y) * (1.0 - smoothstep(0.5, 0.85, abs(n.y))) * 1.4 * clamp(6.0 / max(fw, 1.0), 0.0, 1.0);
      }
      c = mix(c, skyColor(ray), min(0.6, a));
      gl_FragColor = vec4(c, 1.0);
    }`);
  const me = new THREE.Mesh(geo, m); me.name = 'CASSINI | astillero'; me.userData.noChunk = true; me.frustumCulled = false; world.add(me); own.push(geo, m);
  console.info(`[SRS] CASSINI: astillero · ${Math.round(geo.attributes.position.count / 3000)}k triángulos · ${(performance.now() - T0).toFixed(0)} ms`);
}
