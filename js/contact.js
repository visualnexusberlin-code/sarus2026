// Contacto con el suelo: lo que hace que un edificio «pese».
//  · groundAO(m, groundY): oscurece el pie de las caras (oclusión de contacto) en el propio shader,
//    por altura sobre el suelo; groundY es un número (llanura) o el atributo 'aB' (base por vértice).
//  · contactShadows(world, feet, own, opts): una mancha oscura radial sobre el suelo bajo cada pie,
//    fusionada en una sola malla (una orden de dibujo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function groundAO(m, { groundY = null, reach = 38, floor = 0.32, key = 'gAO' } = {}) {
  if (m.userData.gAO) return m; m.userData.gAO = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    const attr = groundY === null;
    const hasB = sh.vertexShader.includes('attribute float aB');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying float vGH;${attr && !hasB ? '\nattribute float aB;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vGH = (modelMatrix * vec4(transformed, 1.0)).y - ${attr ? '(aB == 0.0 ? -1e5 : aB)' : Number(groundY).toFixed(2)};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGH;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float t = clamp(vGH / ${Number(reach).toFixed(1)}, 0.0, 1.0);
          diffuseColor.rgb *= mix(${Number(floor).toFixed(3)}, 1.0, t * t * (3.0 - 2.0 * t)); }`);
  };
  m.customProgramCacheKey = () => prevKey() + '|' + key + (groundY === null ? 'a' : groundY) + reach + floor;
  return m;
}

// feet: [{ x, z, y, r, rx?, rz?, rot? }] — r radio de la mancha; rx/rz para elipses alineadas con rot
export function contactShadows(world, feet, own, { strength = 0.78, lift = 0.35, seg = 20, name = 'CONTACT | sombras de pie' } = {}) {
  if (!feet.length) return null;
  const list = [];
  for (const f of feet) {
    const g = new THREE.CircleGeometry(1, seg); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, a = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); a[i] = d < 0.01 ? strength : 0; }
    g.setAttribute('aA', new THREE.BufferAttribute(a, 1));
    g.scale(f.rx ?? f.r, 1, f.rz ?? f.r); if (f.rot) g.rotateY(f.rot); g.translate(f.x, f.y + lift, f.z);
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    list.push(g.index ? g.toNonIndexed() : g);
  }
  const gg = mergeGeometries(list, false); list.forEach((q) => q.dispose());
  // núcleo más denso: la sombra cae rápido cerca del pie y se abre en penumbra
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.MultiplyBlending, premultipliedAlpha: true,
    vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vA; void main(){ float k = pow(vA, 0.7); gl_FragColor = vec4(vec3(1.0 - k), 1.0); }',
  });
  const mesh = new THREE.Mesh(gg, m); mesh.name = name; mesh.renderOrder = 1; mesh.frustumCulled = false;
  world.add(mesh); own.push(gg, m);
  return mesh;
}
