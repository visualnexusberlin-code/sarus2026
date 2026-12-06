// ─────────────────────────────────────────────────────────────
//  SARUS · oclusión y desgaste de las estructuras (dic. 2026)
//  Las estructuras de MIRANDA, ENCÉLADO, TRITÓN y PLUTÓN son cajas y cilindros fusionados con un color liso:
//  sin oclusión se leían planas y de juguete. Sin coste de postproceso:
//   · cada pieza lleva su pie y su altura (aB, aH); el shader oscurece el arranque de cada pieza (contacto)
//     y las caras que miran abajo (cielo tapado), solo en la luz ambiente y un poco en la directa;
//   · manchas amplias y chorreones irregulares desde el borde superior de cada pieza, que se funden con la distancia
//     (sin rejillas ni repeticiones que delaten el truco).
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';

// Anota en cada geometría su pie y su altura (antes de fusionar). Devuelve la lista.
export function tagParts(list) {
  for (const g of list) {
    g.computeBoundingBox();
    const b = g.boundingBox, n = g.attributes.position.count;
    g.setAttribute('aAoB', new THREE.Float32BufferAttribute(new Float32Array(n).fill(b.min.y), 1));
    g.setAttribute('aAoH', new THREE.Float32BufferAttribute(new Float32Array(n).fill(Math.max(0.5, b.max.y - b.min.y)), 1));
  }
  return list;
}
export const AO_ATTRS = ['position', 'normal', 'aAoB', 'aAoH'];

const GLSL = /* glsl */`
  float aoH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float aoN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(aoH(i), aoH(i + vec2(1, 0)), f.x), mix(aoH(i + vec2(0, 1)), aoH(i + vec2(1, 1)), f.x), f.y); }`;

// o.k: fuerza general (1) · o.grime: desgaste (0–1) · o.tint: color de la mugre
export function archAO(m, key, o = {}) {
  const k = o.k ?? 1, grime = o.grime ?? 0.6, tint = o.tint ?? [0.8, 0.78, 0.74];
  const f = (x) => x.toFixed(3);
  const prev = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null;   // muro cortina u otro parche: se encadena
  const prevKey = prev && m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aAoB; attribute float aAoH; varying vec3 vAoW; varying vec3 vAoN; varying vec2 vAoB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAoW = (modelMatrix * vec4(transformed, 1.0)).xyz; vAoN = normalize(mat3(modelMatrix) * objectNormal); vAoB = vec2(aAoB, aAoH);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAoW; varying vec3 vAoN; varying vec2 vAoB;\n${GLSL}`)
      .replace('void main() {', 'void main() {\n  float aoF = 1.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 Nw = normalize(vAoN);
        float h = vAoW.y - vAoB.x, H = vAoB.y, top = H - h;
        float far_ = smoothstep(250.0, 1400.0, length(vAoW - cameraPosition));
        // contacto: el arranque de cada pieza se oscurece (con un borde irregular, no una franja recta)
        float rr = min(12.0, 0.45 * H + 0.8) * (0.75 + 0.5 * aoN(vAoW.xz * 0.11 + vAoW.y * 0.05));
        float has = step(0.01, H);                                  // pieza sin anotar: solo cielo tapado y manchas
        float contact = (1.0 - smoothstep(0.0, rr, h)) * has;
        // cielo tapado: caras hacia abajo, y algo las laterales
        float sky = 0.5 + 0.5 * Nw.y;
        aoF = mix(1.0, (1.0 - 0.62 * contact) * mix(0.42, 1.0, sky), ${f(Math.min(1, k))});
        // desgaste: manchas amplias y chorreones desde el borde superior de cada pieza
        float side = 1.0 - smoothstep(0.35, 0.7, abs(Nw.y));
        vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), Nw) + vec3(1e-5));
        float u = dot(vAoW, T);
        float stx = aoN(vec2(u * 0.9, 3.1)) * aoN(vec2(u * 0.23, 7.7));
        float streak = smoothstep(0.3, 0.75, stx) * (1.0 - smoothstep(0.0, 4.0 + 10.0 * aoN(vec2(u * 0.4, 1.3)), top)) * side * has;
        float blot = smoothstep(0.35, 0.85, aoN(vAoW.xz * 0.045 + vAoW.y * 0.03) * 0.65 + aoN(vec2(u, vAoW.y) * 0.17) * 0.35);
        float g = (0.35 * streak + 0.22 * blot + 0.18 * contact) * ${f(grime)} * (1.0 - far_);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(${tint.map(f).join(', ')}) * 0.7, g);
        diffuseColor.rgb *= mix(1.0, aoF, 0.45);                 // parte en la luz directa (contacto suave bajo el sol)
      }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= aoF; reflectedLight.indirectSpecular *= mix(1.0, aoF, 0.7);`);
  };
  m.customProgramCacheKey = () => prevKey() + '|archAO|' + key;
  return m;
}

// Sombras de contacto en el suelo (contact.js) bajo las piezas que arrancan del terreno: la caja deja de «flotar»
// sobre el hielo claro. ground(x, z): altura natural del terreno en ese punto.
export function contactFeet(list, ground, feet = []) {
  for (const g of list) {
    const b = g.boundingBox; if (!b) continue;
    const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
    if (h < 1.5 || w * d < 6 || w > 160 || d > 160) continue;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, gy = ground(cx, cz);
    if (!Number.isFinite(gy)) continue;
    const off = b.min.y - gy;
    if (off > 20 || off < -8) continue;                   // lo que nace del suelo, de un zócalo o de otra pieza (no lo colgado ni lo enterrado)
    const pad = Math.min(9, 1.5 + h * 0.25);
    feet.push({ x: cx, z: cz, y: b.min.y, rx: w / 2 + pad, rz: d / 2 + pad });
  }
  return feet;
}
