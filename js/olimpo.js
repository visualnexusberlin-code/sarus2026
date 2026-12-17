// OLYMPUS (dic. 2026, referencias de Dear): el Monte Olimpo como domo ominoso con el sol rompiendo por la cresta, y el terreno de alrededor
// poblado de plataformas circulares, costillares en ruinas, torres a contraluz, peñascos y luces sueltas.
//   · domo: escudo con escarpe en los hombros (el Olympus Mons real lo tiene, de hasta 8 km), bajo el sol de la recta larga
//   · sol: en Marte el cielo se vuelve azul alrededor del sol al atardecer (el polvo fino dispersa el azul hacia delante): de ahí el núcleo cian
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmosGLSL, registerAtmos } from './atmosphere.js';
import { conGrabado } from './grabado.js';
import { buildBajada } from './olimpo_caldera.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const h2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ── Domo ──
function domo(world, own, sun, eye, piso, cal) {
  const D = 9600, R = 6700, hz = Math.hypot(sun.x, sun.z), ux = sun.x / hz, uz = sun.z / hz, cx = eye.x + ux * D, cz = eye.z + uz * D;
  const top = eye.y + D * sun.y / hz + 18, y0 = Math.min(piso(cx, cz), piso(cx + R * 0.8, cz), piso(cx - R * 0.8, cz), piso(cx, cz + R * 0.8), piso(cx, cz - R * 0.8)) - 120, H = top - y0;
  const NA = 220, U = []; for (let i = 0; i <= 26; i++) U.push(i / 26 * 0.8); U.push(0.806, 0.812, 0.818, 0.824); for (let i = 1; i <= 18; i++) U.push(0.824 + i / 18 * 0.176);
  const perfil = (u, a) => {
    const ca = Math.cos(a), sa = Math.sin(a), hom = 0.46 + 0.05 * Math.sin(a * 2 + 1.3) + 0.035 * (vn(ca * 5 + 9, sa * 5 + 9) - 0.5);
    let h = u <= 0.812 ? hom + (1 - hom) * Math.pow(Math.max(0, 1 - (u / 0.815) ** 2.15), 0.86) : hom * (1 - 0.36 * sst(0.812, 0.824, u)) * Math.pow(1 - sst(0.83, 1.0, u), 1.15);
    const blq = vn(ca * 46 + u * 60, sa * 46 + 3), m = sst(0.56, 0.74, u) * (1 - sst(0.95, 1, u)); h += m * (Math.round(blq * 4) / 4 - 0.35) * 0.03;                      // caserío y bosque de antenas en los hombros
    if (u > 0.824) h = h * 0.55 + Math.round(h * 15) / 15 * 0.45;                                                                                             // terrazas del faldón
    return y0 + H * Math.max(0, h) + (vn(ca * 9 + u * 14, sa * 9) - 0.5) * 34 * sst(0.1, 0.5, u);
  };
  const pos = [], idx = [], inf = []; for (const u of U) for (let j = 0; j <= NA; j++) { const a = j / NA * TAU, r = u * R * (1 + 0.05 * Math.sin(a * 3 + 0.7) * u); let y = perfil(u, a === TAU ? 0 : a); const X = cx + Math.cos(a) * r, Z = cz + Math.sin(a) * r; if (u > 0.812) y = Math.min(y, piso(X, Z) + H * 0.34 * (1 - sst(0.824, 0.97, u)) - 40 * sst(0.9, 1, u));   // el faldón se apoya en el terreno (hacia la caldera cae como pared)
    pos.push(X, y, Z); inf.push(u, a * R); }
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(inf, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { uY: { value: new THREE.Vector2(y0, H) }, uT: { value: 0 }, uCal: { value: new THREE.Vector3(cal.x, cal.z, cal.r) } },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec2 aI; varying vec3 vW, vN; varying vec2 vI; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vI = aI; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}` });
  registerAtmos(m, () => `#include <common>\n#include <logdepthbuf_pars_fragment>
    varying vec3 vW, vN; varying vec2 vI; uniform vec2 uY; uniform float uT; uniform vec3 uCal; ${atmosGLSL()}
    float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(oh(i), oh(i+vec2(1,0)), f.x), mix(oh(i+vec2(0,1)), oh(i+vec2(1,1)), f.x), f.y); }
    void main(){
      #include <logdepthbuf_fragment>
      if (vI.x > 0.8242 && distance(vW.xz, uCal.xy) < uCal.z - 30.0) discard;   // dentro del cráter no hay faldón: baja la ciudad escalonada (olimpo_caldera.js)
      vec3 ray = vW - cameraPosition; float d = length(ray); ray /= d; vec3 n = normalize(vN); if (dot(n, ray) > 0.0) n = -n;
      float y = clamp((vW.y - uY.x) / uY.y, 0.0, 1.0), ang = acos(clamp(dot(ray, SUN_DIR), -1.0, 1.0)), fw = length(fwidth(vec2(vI.y, vW.y)));
      float tex = on(vec2(vI.y * 0.004, vW.y * 0.02)) * 0.6 + on(vec2(vI.y * 0.017, vW.y * 0.07)) * 0.4;
      vec3 c = mix(vec3(0.026, 0.0105, 0.0135), vec3(0.095, 0.02, 0.008), smoothstep(0.1, 0.95, y)) * (0.6 + 0.8 * tex);
      // la luz se derrama desde la cresta: rojo vivo bajo el sol, que se apaga hacia los hombros
      c += vec3(1.0, 0.16, 0.012) * (1.15 * exp(-ang * 7.4) + 0.2 * exp(-ang * 2.7)) * (0.35 + 0.65 * y) * (0.82 + 0.36 * tex);
      float canto = pow(1.0 - abs(dot(n, ray)), 7.0); c += vec3(1.6, 0.75, 0.22) * canto * exp(-ang * 4.0) * smoothstep(0.5, 0.9, y);
      // luces: puntos sueltos, hileras y franjas, más densas en los hombros y el faldón
      vec2 q = vec2(vI.y, vW.y) / vec2(130.0, 58.0), ce = floor(q), f = (fract(q) - 0.5) * vec2(130.0, 58.0); float r = max(6.0, fw * 0.8), z = on(ce * 0.07 + 3.0);
      float p = step(0.975 - 0.07 * smoothstep(0.55, 0.85, z) + 0.02 * smoothstep(0.55, 0.9, y), oh(ce)), ap = min(1.0, 11.0 / r); vec2 de = f - (vec2(oh(ce + 5.0), oh(ce + 9.0)) - 0.5) * vec2(90.0, 34.0);
      float par = 0.8 + 0.2 * sin(uT * (1.0 + 3.0 * oh(ce + 2.0)) + oh(ce) * 40.0); vec3 lc = mix(vec3(1.0, 0.9, 0.78), vec3(1.0, 0.45, 0.16), step(0.55, oh(ce + 13.0))); lc = mix(lc, vec3(1.0, 0.08, 0.03), step(0.9, oh(ce + 21.0)));
      c += lc * p * (1.0 - smoothstep(r * 0.4, r, length(de))) * 3.4 * ap * par;
      float fila = floor(vW.y / 190.0), fy = abs(fract(vW.y / 190.0) - 0.5) * 190.0, rf = max(4.0, fw * 0.6), tramo = step(0.84, oh(vec2(floor(vI.y / 900.0), fila))); c += vec3(1.0, 0.3, 0.07) * tramo * (1.0 - smoothstep(rf * 0.5, rf, fy)) * (0.4 + 0.6 * step(0.4, oh(vec2(floor(vI.y / 60.0), fila)))) * 1.1 * min(1.0, 6.0 / rf);
      float a = fogAmount(cameraPosition, ray, d, ${'0.00003'}); c = mix(c, skyColor(ray), min(0.6, 0.03 + 0.1 * a + 0.5 * a * (1.0 - smoothstep(-0.02, 0.28, y))));
      gl_FragColor = vec4(c, 1.0);
    }`);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -1; me.name = 'OLIMPO | domo'; me.userData.noChunk = true; world.add(me); own.push(g, m);
  // velo horizontal de luz a la altura de la cresta (por detrás del domo)
  const sg = new THREE.PlaneGeometry(2, 2), sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uS: { value: sun.clone().normalize() } },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform vec3 uS; varying vec2 vQ; void main(){ vQ = position.xy; vec3 s = normalize(uS), r = normalize(cross(vec3(0.0, 1.0, 0.0), s)), u = cross(s, r); vec3 w = cameraPosition + (s + r * position.x * 0.95 + u * position.y * 0.055) * 60000.0; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec2 vQ; void main(){\n#include <logdepthbuf_fragment>\nfloat a = exp(-vQ.y * vQ.y * 26.0) * exp(-abs(vQ.x) * 3.2) * (1.0 - smoothstep(0.75, 1.0, abs(vQ.x))) * 0.5 + exp(-vQ.y * vQ.y * 5.0) * exp(-vQ.x * vQ.x * 22.0) * 0.22; gl_FragColor = vec4(vec3(0.95, 1.0, 0.92) * a, 1.0); }` });
  const st = new THREE.Mesh(sg, sm); st.frustumCulled = false; st.renderOrder = 2; st.name = 'OLIMPO | velo'; world.add(st); own.push(sg, sm);
  return { mat: m, x: cx, z: cz, R };
}

// ── Terreno habitado ──
export function buildOlimpo({ world, own, track, ground, sun, eye, vale, cal }) {
  const T0 = performance.now(), dm = domo(world, own, sun, eye, ground, cal), L = { metal: [], oscuro: [], hormigon: [], luz: [], fria: [], roja: [] }, lc = {}, _p = V(0, 0, 0);
  buildBajada({ world, own, dm, cal, piso: ground, uT: dm.mat.uniforms.uT });
  let a0 = 3301; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, R = (a, b) => a + (b - a) * r();
  const put = (k, g) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); L[k].push(g); return g; };
  const q0 = new THREE.Quaternion(), up = V(0, 1, 0), bar = (k, a, b, w, h = w) => { const d = b.clone().sub(a), l = d.length(); if (l < 0.05) return; const g = new THREE.BoxGeometry(w, l, h); g.applyQuaternion(q0.setFromUnitVectors(up, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); put(k, g); };
  const dist = (x, z) => { track.locate(_p.set(x, 0, z), lc); return lc.far ? 1e4 : lc.dist; };
  const libre = (x, z, rad) => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; if (dist(x + Math.cos(a) * rad, z + Math.sin(a) * rad) < 42) return false; } return dist(x, z) > 42; };
  const nivel = (x, z, rad) => { let lo = 1e9, hi = -1e9; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; for (const q of [0.5, 1]) { const y = ground(x + Math.cos(a) * rad * q, z + Math.sin(a) * rad * q); lo = Math.min(lo, y); hi = Math.max(hi, y); } } return [lo, hi]; };
  const F = track.frame(), usados = []; const aparte = (x, z, rad) => usados.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + rad);

  // sector de corona circular con cantos (anillos de las plataformas)
  const sector = (k, x, z, r0, r1, y0, y1, a0s, a1s) => { const n = Math.max(2, Math.ceil((a1s - a0s) * 11)), pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = a0s + (a1s - a0s) * i / n, c = Math.cos(a), s = Math.sin(a); pos.push(x + c * r0, y0, z + s * r0, x + c * r1, y0, z + s * r1, x + c * r1, y1, z + s * r1, x + c * r0, y1, z + s * r0); } for (let i = 0; i < n; i++) { const b = i * 4, d = b + 4; idx.push(b + 3, d + 3, b + 2, d + 3, d + 2, b + 2, b + 1, b + 2, d + 1, b + 2, d + 2, d + 1, b, d, b + 3, d, d + 3, b + 3); } if (a1s - a0s < TAU - 0.01) { const e = n * 4; idx.push(0, 3, 1, 3, 2, 1, e, e + 1, e + 3, e + 3, e + 1, e + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); g.dispose(); h.computeVertexNormals(); put(k, h); };
  const surcos = [];
  const plataforma = (x, z, rad) => {
    const [lo, hi] = nivel(x, z, rad), y = lo + (hi - lo) * 0.72, b = lo - 30; usados.push([x, z, rad * 1.1]); surcos.push(new THREE.Vector4(x, z, rad, 1));
    sector('oscuro', x, z, 0.5, rad * 0.97, b, y - 4, 0, TAU);
    for (const [q0r, q1r, h, n, hueco] of [[0.93, 1.0, 9, 5, 0.12], [0.8, 0.86, 5, 7, 0.2], [0.64, 0.71, 12, 4, 0.16], [0.5, 0.54, 6, 6, 0.3], [0.36, 0.43, 14, 3, 0.1]]) { let a = r() * TAU; for (let i = 0; i < n; i++) { const w = TAU / n; if (r() > 0.1) sector('metal', x, z, rad * q0r, rad * q1r, y - 8, y + h + R(-1.5, 1.5), a, a + w * (1 - hueco * R(0.4, 1.6))); a += w; } for (let i = 0; i < 22; i++) { const e = r() * TAU, rr = rad * (q0r - 0.012), g = new THREE.BoxGeometry(2.4, 1, 2.4); g.translate(x + Math.cos(e) * rr, y + 1.5, z + Math.sin(e) * rr); put(i % 6 === 0 ? 'fria' : 'luz', g); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, c = Math.cos(a), s = Math.sin(a); if (r() > 0.3) bar('metal', V(x + c * rad * 0.34, y + 6, z + s * rad * 0.34), V(x + c * rad * 0.94, y + 4, z + s * rad * 0.94), rad * 0.035, 5); }
    sector('metal', x, z, 0.5, rad * 0.3, y - 4, y + 17, 0, TAU); sector('oscuro', x, z, 0.5, rad * 0.22, y, y + 26, 0, TAU); sector('metal', x, z, rad * 0.2, rad * 0.225, y + 20, y + 30, 0.4, 5.2);
    // núcleo: máquina apretada de bloques, esfera y aguja
    const e = rad * 0.15; { const g = new THREE.SphereGeometry(e * 0.62, 20, 14); g.translate(x, y + 26 + e * 0.6, z); put('metal', g); } for (let i = 0; i < 34; i++) { const a = r() * TAU, rr = e * R(0.35, 1.15), w = e * R(0.12, 0.42), h = e * R(0.3, 1.5) * (1.3 - rr / e * 0.6), g = new THREE.BoxGeometry(w, h, w * R(0.5, 1.4)); g.rotateY(a); g.translate(x + Math.cos(a) * rr, y + 24 + h / 2, z + Math.sin(a) * rr); put(r() > 0.45 ? 'metal' : 'oscuro', g); }
    bar('oscuro', V(x + e * 0.8, y + 24, z), V(x + e * 0.8, y + 26 + e * 4.6, z), 4); bar('oscuro', V(x + e * 0.8, y + 24, z), V(x + e * 0.8, y + 26 + e * 3, z), 8); for (const h of [4.6, 2.2]) { const g = new THREE.BoxGeometry(3, 3, 3); g.translate(x + e * 0.8, y + 27 + e * h, z); put('roja', g); } for (let i = 0; i < 9; i++) { const a = r() * TAU, g = new THREE.BoxGeometry(5, 2, 5); g.translate(x + Math.cos(a) * e * 1.05, y + 30 + r() * e, z + Math.sin(a) * e * 1.05); put('luz', g); }
  };
  // costillar: medio casco de cuadernas y largueros, roto por arriba, con su contrafuerte aligerado
  const ruina = (x, z, ry, s) => {
    const y = nivel(x, z, 34 * s)[0] - 3, c = Math.cos(ry), si = Math.sin(ry), W = (a, b, d) => V(x + (a * c + d * si) * s, y + b * s, z + (-a * si + d * c) * s); usados.push([x, z, 52 * s]);
    const n = 11, rad = 46, pt = (i, t) => { const a = t * 1.42; return W((i - n / 2) * 7.4, rad * (1 - Math.cos(a)) * 1.12, -rad * Math.sin(a) + 20); }, corte = Array.from({ length: n }, (_, i) => 0.62 + 0.38 * Math.sin(i * 0.55 + 0.4) + R(-0.16, 0.12));
    for (let i = 0; i < n; i++) { const m = Math.min(1.12, corte[i]); let p = pt(i, 0); for (let k = 1; k <= 9; k++) { const q = pt(i, m * k / 9); bar('oscuro', p, q, 1.7 * s, 3.2 * s); p = q; } if (r() > 0.4) bar('oscuro', p, p.clone().add(V(R(-3, 3), R(5, 16), R(-3, 3)).multiplyScalar(s)), 0.9 * s); }
    for (let k = 0; k < 17; k++) { const t = 0.05 + k * 0.062; for (let i = 0; i < n - 1; i++) if (t < Math.min(corte[i], corte[i + 1]) && r() > 0.16 + t * 0.22) bar('oscuro', pt(i, t), pt(i + 1, t), (k % 3 ? 0.8 : 1.5) * s); }
    for (const i of [2, 6, 9]) { const t = Math.min(0.92, corte[i]), top = pt(i, t), b0 = W((i - n / 2) * 7.4, -4, -rad - 26), m = []; bar('oscuro', top, b0, 2 * s, 3 * s); const b1 = pt(i, 0.12); for (let k = 0; k <= 6; k++) m.push([top.clone().lerp(b0, k / 6), pt(i, t * (1 - k / 6))]); for (let k = 1; k < 6; k++) { bar('oscuro', m[k][0], m[k][1], 0.9 * s); bar('oscuro', m[k][0], m[k + 1 > 6 ? 6 : k + 1][1], 0.7 * s); } bar('oscuro', b0, b1, 1.6 * s); }
    for (let k = 0; k < 12; k++) { const a = r() * TAU, d = R(24, 62) * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = ground(px, pz); if (dist(px, pz) < 30) continue; if (k % 3) bar('oscuro', V(px, py - 2, pz), V(px + R(-9, 9) * s, py + R(5, 22) * s, pz + R(-9, 9) * s), R(0.8, 2.2) * s, R(0.8, 5) * s); else { const g = new THREE.BoxGeometry(R(8, 18) * s, R(1, 2) * s, R(8, 22) * s); g.rotateX(R(-0.6, 0.6)); g.rotateZ(R(-0.7, 0.7)); g.rotateY(a); g.translate(px, py + 3 * s, pz); put('oscuro', g); } }
  };
  // torres: pilares colosales de pie acampanado unidos por pasarelas, con bandejas en voladizo
  const torres = (x, z, ry, H, nT) => {
    const c = Math.cos(ry), si = Math.sin(ry), esp = H * 0.21, base = []; usados.push([x, z, esp * nT * 0.6]);
    for (let i = 0; i < nT; i++) { const o = (i - (nT - 1) / 2) * esp, px = x + o * c, pz = z - o * si, y = nivel(px, pz, H * 0.07)[0] - 20, h = H * [1, 0.86, 0.68, 0.9][i % 4] * R(0.94, 1.06), w = H * R(0.052, 0.064); base.push([px, y, pz, h, w]);
      const cil = (k, r0, r1, y0, y1, sg = 18) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, sg, 1); g.translate(px, y + (y0 + y1) / 2, pz); put(k, g); };
      cil('hormigon', w * 1.5, w * 0.98, 0, h * 0.14); cil('hormigon', w * 0.98, w * 0.94, h * 0.14, h * 0.36); cil('metal', w * 1.22, w * 1.22, h * 0.36, h * 0.46, 12); cil('oscuro', w * 1.02, w * 0.98, h * 0.46, h * 0.83); cil('metal', w * 1.2, w * 1.14, h * 0.83, h * 0.92, 10); cil('oscuro', w * 0.7, w * 0.6, h * 0.92, h); bar('oscuro', V(px, y + h, pz), V(px, y + h * 1.14, pz), w * 0.12);
      for (let k = 0; k < 16; k++) { const a = r() * TAU, hh = h * R(0.36, 0.94), e = w * R(0.2, 0.5), g = new THREE.BoxGeometry(e, e * R(1, 3.4), e); g.rotateY(a); g.translate(px + Math.cos(a) * w * 1.1, y + hh, pz + Math.sin(a) * w * 1.1); put(k % 2 ? 'metal' : 'oscuro', g); } for (let k = 0; k < 10; k++) { const a = r() * TAU, g = new THREE.BoxGeometry(w * 0.13, w * 0.07, w * 0.13); g.translate(px + Math.cos(a) * w * 1.24, y + h * R(0.37, 0.91), pz + Math.sin(a) * w * 1.24); put('luz', g); } { const g = new THREE.BoxGeometry(w * 0.2, w * 0.2, w * 0.2); g.translate(px, y + h * 1.14, pz); put('roja', g); }
      if (i === 0 || i === nT - 1) { const sg = i ? 1 : -1; for (let k = 0; k < 5; k++) { const hh = y + h * (0.46 + k * 0.085), l = w * R(1.6, 2.7); bar('oscuro', V(px + sg * c * w * 0.9, hh, pz - sg * si * w * 0.9), V(px + sg * c * (w + l), hh, pz - sg * si * (w + l)), w * 0.34, w * 0.16); } } }
    for (let i = 0; i < nT - 1; i++) { const A = base[i], B = base[i + 1], hm = Math.min(A[1] + A[3], B[1] + B[3]), lo = Math.max(A[1], B[1]); for (let k = 0; k < 6; k++) { const y = lo + (hm - lo) * (0.44 + k * 0.088); if (r() > 0.14) bar('oscuro', V(A[0], y, A[2]), V(B[0], y, B[2]), A[4] * 0.5, A[4] * 0.24); } }
  };
  // ── Reparto a lo largo de la vuelta ──
  const busca = (n, tam, dMin, dMax, desn, fn, sep = 1) => { let k = 0; for (let t = 0; t < n * 90 && k < n; t++) { const s = (k + r()) / n * track.length; track.sample(track.wrap(s), F); const T = tam(), d = T + R(dMin, dMax), sg = r() > 0.5 ? 1 : -1, rx = V(F.right.x, 0, F.right.z).normalize(), x = F.pos.x + rx.x * sg * d, z = F.pos.z + rx.z * sg * d; if (!libre(x, z, T) || !aparte(x, z, T * sep) || !vale(x, z, T)) continue; if (dMax > 400 && Math.abs(((Math.atan2(z - eye.z, x - eye.x) - Math.atan2(sun.z, sun.x)) % TAU + TAU * 1.5) % TAU - Math.PI) < 0.34) continue; const [lo, hi] = nivel(x, z, T); if (hi - lo > desn * T) continue; fn(x, z, T, s); k++; } return k; };
  const nP = busca(7, () => R(95, 190), 50, 190, 0.62, plataforma, 1.15);
  const nT = busca(7, () => R(70, 120), 190, 620, 1.1, (x, z, T) => torres(x, z, R(0, 3.1), R(300, 520), 3 + (r() > 0.6 ? 1 : 0)));
  const nR = busca(22, () => R(34, 70), 16, 150, 1.0, (x, z, T) => ruina(x, z, r() * TAU, T / 46), 0.9);
  // peñascos oscuros, partidos en estratos
  const pe = []; busca(34, () => R(16, 62), 14, 260, 2.2, (x, z, T) => { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = V(0, 0, 0), k = r() * 50; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const cr = 1 - Math.abs(2 * vn(v.x * 1.7 + k + v.y, v.z * 1.7 - v.y * 1.3) - 1), e = 0.58 + 0.46 * cr + 0.2 * vn(v.x * 5 + k, v.y * 5 + v.z * 4) + 0.1 * Math.floor(v.y * 3.2 + cr) / 3; p.setXYZ(i, v.x * e * T * 1.25, v.y * e * T * 0.98, v.z * e * T * 0.85); } g.rotateZ(R(-0.3, 0.3)); g.rotateY(r() * 6); g.translate(x, nivel(x, z, T * 0.6)[0] + T * 0.1, z); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const w = new THREE.BufferGeometry(); w.setAttribute('position', g.attributes.position); w.computeVertexNormals(); g.dispose(); pe.push(w); usados.push([x, z, T]); }, 0.8);
  if (pe.length) { const g = mergeGeometries(pe, false); pe.forEach((q) => q.dispose()); const rm = new THREE.MeshStandardMaterial({ color: 0x3b2018, roughness: 0.94, metalness: 0, flatShading: true }); own.push(rm); const m = new THREE.Mesh(g, rm); m.receiveShadow = true; m.name = 'OLIMPO | peñascos'; world.add(m); own.push(g); }
  // luces del llano
  { const P = [], K = []; for (let t = 0; t < 900 && P.length < 330 * 3; t++) { const a = r() * TAU, d = 500 + 3800 * r(), x = Math.cos(a) * d, z = Math.sin(a) * d; if (dist(x, z) < 60) continue; P.push(x, ground(x, z) + R(3, 14), z); const k = r(); K.push(...(k < 0.5 ? [1, 0.86, 0.66] : k < 0.8 ? [1, 0.5, 0.18] : [1, 0.06, 0.04]), r()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: dm.mat.uniforms.uT },
      vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 aK; uniform float uT; varying vec4 vK; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = clamp(9000.0 / max(d, 1.0), 3.0, 22.0); vK = vec4(aK.rgb, (0.75 + 0.25 * sin(uT * (0.6 + 3.0 * aK.w) + aK.w * 60.0)) * smoothstep(6500.0, 1200.0, d) * smoothstep(20.0, 90.0, d));\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec4 vK; void main(){\n#include <logdepthbuf_fragment>\nfloat q = length(gl_PointCoord * 2.0 - 1.0); if (q > 1.0) discard; gl_FragColor = vec4(vK.rgb * (exp(-q * q * 16.0) * 3.0 + exp(-q * 4.0) * 0.3 * (1.0 - q)) * vK.a, 1.0); }` }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; p.name = 'OLIMPO | luces'; world.add(p); own.push(g, m); }

  const p = '(abs(gn.y) > 0.7 ? vGrW.xz : abs(gn.x) > abs(gn.z) ? vGrW.zy : vGrW.xy) * 0.8', std = (c, ro, me) => new THREE.MeshStandardMaterial({ color: c, roughness: ro, metalness: me }), luz = (e, k) => new THREE.MeshStandardMaterial({ color: 0x100806, emissive: e, emissiveIntensity: k });
  const M = { metal: conGrabado(std(0x5c4a40, 0.46, 0.45), { p, prof: 1.1, tono: [0.35, 1.9], k: 0, emb: 0 }), oscuro: std(0x1c1412, 0.82, 0.2), hormigon: conGrabado(std(0xa58a72, 0.9, 0), { p, prof: 0.8, tono: [0.55, 1.4], k: 0, emb: 0 }), luz: luz(0xff9440, 5), fria: luz(0xbfe8ff, 5), roja: luz(0xff2410, 5) };
  let tri = 0; for (const [k, l] of Object.entries(L)) { if (!l.length) { M[k].dispose(); continue; } const g = mergeGeometries(l, false); l.forEach((q) => q.dispose()); tri += g.index.count / 3; const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; m.castShadow = k === 'oscuro'; M[k].userData.detailed = true; m.name = 'OLIMPO | ' + k; world.add(m); own.push(g, M[k]); }
  console.info(`[SRS] OLIMPO: ${nP} plataformas, ${nT} grupos de torres, ${nR} ruinas · ${Math.round(tri / 1000)}k triángulos · ${(performance.now() - T0).toFixed(0)} ms`);
  return { surcos, update(t) { dm.mat.uniforms.uT.value = t; } };
}
