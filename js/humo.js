// Incendios sobre el hielo (dic. 2026), a partir de la referencia de Dear: columnas de humo negro que el viento tumba, fuego en la base,
// brasas y restos quemados. Cada columna es una cinta que mira a la cámara y se dobla con el viento; el volumen lo da el ruido del shader.
// El resplandor sobre el hielo lo pinta el material del suelo con `focos` (x, z, radio, fuerza).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NOISE = /* glsl */`
  float qH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float qN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0); return mix(mix(qH(i), qH(i+vec2(1,0)), f.x), mix(qH(i+vec2(0,1)), qH(i+vec2(1,1)), f.x), f.y); }
  float qF(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 4; i++) { a += qN(p) * w; p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.07 + vec2(1.7, 9.2); w *= 0.5; } return a; }
  float qB(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += abs(2.0 * qN(p) - 1.0) * w; p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + vec2(4.1, 2.9); w *= 0.52; } return a; }`;

export function buildIncendios(world, own, { sites, wind, sun, haze = [0.2, 0.26, 0.27], hazeK = 0.00014 }) {
  const uT = { value: 0 }, W = wind.clone().setY(0).normalize(), SEG = 30, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pos = [], idx = []; for (let j = 0; j <= SEG; j++) for (const x of [-1, 1]) pos.push(x, j / SEG, 0); for (let j = 0; j < SEG; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const mat = (s, i) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uT, uP: { value: new THREE.Vector4(s.h, s.w, s.bend ?? 0.75, i * 17.3) }, uFuego: { value: s.k ?? 1 }, uW: { value: W }, uSun: { value: sun }, uHaze: { value: new THREE.Vector3(...haze) } },
    vertexShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform vec4 uP; uniform vec3 uW, uSun; varying vec2 vQ; varying vec2 vM; varying float vD, vS;
      vec3 eje(float t){ return vec3(0.0, uP.x * t, 0.0) + uW * uP.x * uP.z * pow(t, 1.3); }
      void main(){
        float t = position.y; vec3 base = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, c = base + eje(t), tg = normalize(eje(t + 0.02) - eje(max(0.0, t - 0.02)));
        vec3 v = normalize(cameraPosition - c), s = normalize(cross(tg, v)); float w = uP.y * (0.95 + 3.6 * pow(t, 0.8));
        vec3 p = c + s * position.x * w; vQ = vec2(position.x, t); vM = vec2(position.x * w, t * length(vec2(uP.x, uP.x * uP.z))); vD = length(cameraPosition - p); vS = dot(s, uSun);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uT, uFuego; uniform vec4 uP; uniform vec3 uHaze; varying vec2 vQ; varying vec2 vM; varying float vD, vS;
      ${NOISE}
      void main(){
        #include <logdepthbuf_fragment>
        float t = vQ.y, r = abs(vQ.x), S = uP.y * 1.5, sube = uT * uP.y * 0.16;
        vec2 p = (vM - vec2(0.0, sube)) / S + uP.w; vec2 q = p + (vec2(qF(p * 0.8 + uT * 0.02), qF(p * 0.8 + 7.0)) - 0.5) * 1.2;
        float b = qB(q), b2 = qB(q + vec2(sign(vS) * 0.16, 0.14)), gr = qF(p * 0.55 + 3.0);
        float d = smoothstep(0.0, 0.3, 1.08 - r * 1.16 - b * (0.5 + 0.42 * t) + (gr - 0.5) * 0.5);
        d *= smoothstep(0.0, 0.015, t) * (1.0 - smoothstep(0.5, 1.0, t + (gr - 0.5) * 0.35)); if (d < 0.004) discard;
        float luz = clamp(0.35 + (b - b2) * 2.4 + vQ.x * vS * 0.5 + 0.2 * t, 0.0, 1.0);
        vec3 c = mix(vec3(0.006, 0.0075, 0.0085), vec3(0.052, 0.064, 0.069), luz * luz);
        // fuego: lenguas en la base y bocanadas sueltas que asoman entre el humo
        vec2 f = (vM * vec2(1.0, 0.62) - vec2(0.0, sube * 2.6)) / (S * 0.5) + uP.w * 2.0; f += (qF(f * 1.4 - uT * 0.3) - 0.5) * 0.9; float n = qF(f);
        float alto = 0.07 + 0.11 * qN(vec2(uT * 0.35 + uP.w, vQ.x * 2.0)), ll = smoothstep(0.46, 0.72, n) * (1.0 - smoothstep(alto * 0.5, alto * 1.5, t)) * smoothstep(0.85, 0.35, r);
        ll += smoothstep(0.66, 0.8, n) * (1.0 - smoothstep(0.1, 0.34, t)) * smoothstep(0.7, 0.3, r) * 0.7; ll = min(1.0, ll) * uFuego;
        c += vec3(1.0, 0.24, 0.045) * exp(-t * 13.0) * (0.25 + 0.75 * luz) * 0.22 * uFuego;                       // el humo se enciende por debajo
        float a = 1.0 - exp(-vD * ${hazeK.toFixed(6)}); c = mix(c, uHaze, a);
        c = mix(c, mix(vec3(2.2, 0.36, 0.05), vec3(4.6, 2.3, 0.75), ll * ll) * (1.0 - 0.55 * a), smoothstep(0.0, 0.5, ll));
        gl_FragColor = vec4(c, max(d * 0.985, smoothstep(0.1, 0.6, ll)));
      }` });
  const restos = [], eP = [], eS = []; let a0 = 4111; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; };
  sites.forEach((s, i) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat(s, i)); m.position.copy(s.p); m.position.y -= 3; m.frustumCulled = false; m.renderOrder = 6; m.name = 'HUMO'; world.add(m); own.push(g, m.material);
    // restos: cuadernas, planchas y depósitos reventados, ya negros
    for (let k = 0; k < 13; k++) { const e = s.w * (0.16 + 0.3 * r()), b = k % 3 === 0 ? new THREE.CylinderGeometry(e * 0.3, e * 0.34, e * 1.6, 9) : new THREE.BoxGeometry(e * (0.1 + 0.5 * r()), e * (0.5 + 1.3 * r()), e * (0.1 + 0.3 * r())); b.deleteAttribute('uv'); b.rotateZ((r() - 0.5) * 1.7); b.rotateY(r() * 6); b.translate(s.p.x + (r() - 0.5) * s.w * 1.7, s.p.y + e * 0.2 * r(), s.p.z + (r() - 0.5) * s.w * 1.7); restos.push(b); }
    for (let k = 0; k < 46; k++) { eP.push(s.p.x + (r() - 0.5) * s.w, s.p.y, s.p.z + (r() - 0.5) * s.w); eS.push(r(), r(), s.w); }
  });
  const rg = mergeGeometries(restos, false); restos.forEach((q) => q.dispose()); const rm = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.95, metalness: 0.1, emissive: 0xff4a10, emissiveIntensity: 0.05 }); const rmesh = new THREE.Mesh(rg, rm); rmesh.name = 'HUMO | restos'; world.add(rmesh); own.push(rg, rm);
  // brasas
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(eP, 3)); eg.setAttribute('aS', new THREE.Float32BufferAttribute(eS, 3));
  const em = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT, uW: { value: W } },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aS; uniform float uT; uniform vec3 uW; varying float vK; void main(){ float t = fract(aS.x + uT * (0.05 + 0.07 * aS.y)); vec3 p = position + vec3(sin(uT * 1.3 + aS.x * 40.0), 0.0, cos(uT * 1.1 + aS.y * 40.0)) * aS.z * 0.14 * t + vec3(0.0, aS.z * 4.2 * t, 0.0) + uW * aS.z * 3.4 * t * t; vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vK = (1.0 - t) * smoothstep(0.0, 0.05, t) * (0.5 + 0.5 * sin(uT * 9.0 + aS.x * 90.0)); gl_PointSize = clamp(2600.0 / max(1.0, -mv.z), 1.4, 9.0);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying float vK; void main(){\n#include <logdepthbuf_fragment>\nfloat r = length(gl_PointCoord * 2.0 - 1.0); if (r > 1.0) discard; gl_FragColor = vec4(vec3(3.4, 1.1, 0.24) * vK * (1.0 - r * r), 1.0); }` });
  const pts = new THREE.Points(eg, em); pts.frustumCulled = false; pts.renderOrder = 7; pts.name = 'HUMO | brasas'; world.add(pts); own.push(eg, em);
  return { uT, focos: sites.map((s) => new THREE.Vector4(s.p.x, s.p.z, s.w * 4.2, s.k ?? 1)), update(t) { uT.value = t; } };
}
