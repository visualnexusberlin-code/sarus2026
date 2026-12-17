// Nave anti-gravedad: física arcade en coordenadas de pista (s, x) + presentación visual.
// Funciona con cualquier modelo de la flota: detecta toberas por el material "Ion"/"Reactor"
// y las puntas de ala por los vértices más exteriores.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { LITE } from './quality.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _e = new THREE.Euler();
const _pl = { pos: new THREE.Vector3(), up: new THREE.Vector3(), right: new THREE.Vector3() };
const _v = new THREE.Vector3(), _sp = new THREE.Vector3();
const ION_RE = /_Ion|Reactor red/i;
const QT = 0.5;
// Desgaste de carrera en el shader (espacio del modelo): mugre, regueros hacia atrás, desconchones, arañazos y hollín trasero.
const WEAR = { CENTAURO: 0.3, RAMA: 0.25, VEGA: 0.4, LUDOX: 0.85, CALIBUR: 0.85, PHANTOM: 0.2, ANTARES: 0.15, 'PRIME-X': 0.8, WOLFEN: 0.6, ADAX: 0.8, X3LEE: 0.45, NEXUS: 0.3, ILION: 0.35, MANTA: 0.35, 'HUE-MING': 0.3 };
// Pulido: normales suavizadas por ángulo (quita el aspecto abollado de mallas generadas)
const POLISH = {};
// cabinas en gota (cristal propio, no recortado del casco): transparencia normal con esta opacidad
const CANOPY_ALPHA = { ALTAIR_Canopy: 0.7 };
const NO_WEAR = /cockpit|Cockpit|Ion|Hover|glass|Glass|canopy|Canopy|visor|Visor|HUD|PILOT|Name|LOGO|lamp|light|Light|Red|Cyan|Chrome/;
// Cabina recortada por máscara: dentro del elipsoide, los píxeles con el color del cristal pintado
// desaparecen del casco y solo esos se dibujan en el cristal (borde exacto, sin dientes de triángulo).
// El cristal es oscuro, casi opaco, con suciedad pegada al marco (_rim, horneado en la flota).
function addCanopy(mat, cfg, glass) {
  const prev = mat.onBeforeCompile;
  const [cx, cy, cz, rx, ry, rz] = cfg.ell || [0, 0, 0, 1, 1, 1];
  const ref = (cfg.ref || [0, 0, 0]).map((v) => (v / 255).toFixed(4));
  const mask = !cfg.none;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vCP;${glass ? '\nattribute float _rim; varying float vRim;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCP = position;${glass ? ' vRim = _rim;' : ''}`);
    const test = mask ? `vec3 cq = (vCP - vec3(${cx}, ${cy}, ${cz})) / vec3(${rx}, ${ry}, ${rz});
      vec3 cs = pow(max(diffuseColor.rgb, 0.0), vec3(1.0 / 2.2));
      float cMx = max(cs.r, max(cs.g, cs.b)), cMn = min(cs.r, min(cs.g, cs.b));
      bool colOk = ${cfg.mode === 'sat' ? `cMx - cMn < ${(+cfg.satTol).toFixed(3)} && dot(cs, vec3(0.2126, 0.7152, 0.0722)) > ${(+cfg.lumMin).toFixed(3)}` : `distance(cs, vec3(${ref.join(',')})) < ${(cfg.tol / 255).toFixed(4)}`};
      bool isGlass = dot(cq, cq) < 1.0 && cq.y > -${(cfg.below ?? 0.3).toFixed(3)} && colOk;` : 'bool isGlass = true;';
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCP;${glass ? '\nvarying float vRim;' : ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${test}
      ${glass ? `if (!isGlass) discard;
      float gN = 0.55 + 0.45 * sin(vCP.x * 41.0 + sin(vCP.z * 17.0) * 2.0) * sin(vCP.z * 29.0 + vCP.y * 13.0);
      float grime = clamp(vRim * (0.75 + 0.5 * gN), 0.0, 1.0);
      diffuseColor.rgb = mix(vec3(0.16, 0.19, 0.2), vec3(0.17, 0.15, 0.12), grime);
      diffuseColor.a = ${cfg.alpha ? `mix(${(+cfg.alpha).toFixed(3)}, 0.95, grime)` : '1.0'};` : 'if (isGlass) discard;'}`);
    if (glass) {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = mix(roughnessFactor, 0.75, grime);')
        .replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment.replace('material.transmission = transmission;', 'material.transmission = transmission * (1.0 - grime * 0.92);'));
    }
  };
  const baseKey = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => baseKey() + (glass ? '|cglass' : '|ccut') + JSON.stringify(cfg);
}

function addWear(mat, k) {
  mat.userData.wear = k;
  const uK = { value: k };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.wearK = uK;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position; vWN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform float wearK;
      float wh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
      float wn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(wh(i), wh(i+vec3(1,0,0)), f.x), mix(wh(i+vec3(0,1,0)), wh(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(wh(i+vec3(0,0,1)), wh(i+vec3(1,0,1)), f.x), mix(wh(i+vec3(0,1,1)), wh(i+vec3(1,1,1)), f.x), f.y), f.z); }
      float wf(vec3 p){ return wn(p) * 0.55 + wn(p * 2.3) * 0.3 + wn(p * 5.1) * 0.15; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 P = vWP; vec3 Nw = normalize(vWN);
      float grime = smoothstep(0.32, 0.72, wf(P * 2.2)) * (0.55 + 0.45 * (1.0 - max(Nw.y, 0.0)));
      float streak = smoothstep(0.55, 0.85, wn(vec3(P.x * 11.0, P.y * 11.0, P.z * 0.55))) * smoothstep(2.5, -2.5, P.z);
      float soot = smoothstep(-1.9, -3.0, P.z) * (0.6 + 0.4 * wn(P * 6.0));
      float chips = smoothstep(0.7, 0.74, wf(P * 11.0 + 3.0)) * smoothstep(0.4, 0.6, wn(P * 2.4));
      float faded = smoothstep(0.62, 0.8, wf(P * 1.3 + 7.0));
      float scratch = smoothstep(0.93, 0.99, wn(vec3(P.x * 3.0, P.y * 70.0, P.z * 3.0))) * smoothstep(0.3, 0.7, wn(P * 1.3));
      vec3 dirt = vec3(0.16, 0.14, 0.12);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.25 + 0.04, 0.6), faded * 0.6 * wearK);
      diffuseColor.rgb = mix(diffuseColor.rgb, dirt * (0.6 + 0.4 * wf(P * 9.0)), clamp(grime * 0.7 + streak * 0.6, 0.0, 0.85) * wearK);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.028, 0.026), soot * 0.7 * wearK);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.61, 0.63), clamp(chips * 0.85 + scratch * 0.7, 0.0, 1.0) * wearK);
      float wearRough = clamp((grime + streak + soot) * wearK, 0.0, 1.0);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = mix(roughnessFactor, 0.85, wearRough * 0.8);');
  };
  const baseKey = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => baseKey() + '|wear';   // intensidad por uniforme: un solo programa para toda la flota
}            // duración del giro brusco asistido

export const SHADOW_ONLY = new THREE.MeshBasicMaterial({ name: 'SHADOW_ONLY', colorWrite: false, depthWrite: false });

// Paleta: las piezas opacas de color liso (sin texturas, sin cristal, sin toberas ni emisores) se funden en un
// solo material por nave (dos si la nave lleva desgaste: con y sin él). Color, metal, rugosidad y emisión de cada
// pieza viajan en los vértices. Antes cada nave costaba entre 8 y 26 draw calls (una por material); ahora 3–6.
// ?nopal desactiva la fusión para comparar.
const NOPAL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nopal');
function palettable(mat) {
  if (NOPAL || !mat || !mat.isMeshStandardMaterial) return false;
  if (ION_RE.test(mat.name) || /_Hover/.test(mat.name) || CANOPY_ALPHA[mat.name]) return false;
  if (mat.userData.canopyCut || mat.userData.canopyGlass) return false;
  if (mat.transmission > 0 || /canopy|cockpit|glass/i.test(mat.name)) return false;   // cristales de cabina: nunca a la paleta (en ligera salían opacos y claros)
  if (mat.transparent || mat.opacity < 1 || mat.alphaTest > 0 || mat.vertexColors) return false;
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap', 'alphaMap', 'lightMap', 'displacementMap']) if (mat[k]) return false;
  if (mat.isMeshPhysicalMaterial && !LITE && (mat.clearcoat > 0 || mat.transmission > 0 || mat.sheen > 0 || mat.iridescence > 0)) return false;   // completa: conserva el barniz
  return true;
}
function addPalette(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 pMR; attribute vec3 pEm; varying vec2 vPMR; varying vec3 vPEm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPMR = pMR; vPEm = pEm;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPMR; varying vec3 vPEm;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n      metalnessFactor = vPMR.x;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = clamp(vPMR.y + roughness - 0.5, 0.0, 1.0);')   // el daño sube la rugosidad del material
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += vPEm;');
  };
  const baseKey = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => baseKey() + '|pal';
}
function paintGeo(g, mat) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), mr = new Float32Array(n * 2), em = new Float32Array(n * 3);
  const ei = mat.emissiveIntensity ?? 1, E = mat.emissive || { r: 0, g: 0, b: 0 };
  for (let i = 0; i < n; i++) {
    c[i * 3] = mat.color.r; c[i * 3 + 1] = mat.color.g; c[i * 3 + 2] = mat.color.b;
    mr[i * 2] = mat.metalness ?? 0; mr[i * 2 + 1] = mat.roughness ?? 0.5;
    em[i * 3] = E.r * ei; em[i * 3 + 1] = E.g * ei; em[i * 3 + 2] = E.b * ei;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('pMR', new THREE.BufferAttribute(mr, 2));
  g.setAttribute('pEm', new THREE.BufferAttribute(em, 3));
  for (const k of ['_rim', 'uv']) if (g.attributes[k]) g.deleteAttribute(k);   // la paleta no usa UV: así no choca el tipo de UV entre piezas
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

// Cristal de cabina por nave (dic. 2026): sin transmisión, las cabinas salían casi blancas (color claro al 82 % de
// opacidad + barniz) y se veían anticuadas. Ahora cada escudería tiene su grado de oscuridad, su tinte y su acabado:
// k (cuánto se conserva del color original: menor = más oscuro), op (opacidad), r (rugosidad: 0,04 espejo, 0,3 satinado),
// m (metalizado: reflejo de espejo), tint (tinte RGB). El piloto se intuye detrás de los reflejos, como en las láminas.
const GLASS = {
  CENTAURO: { k: 0.05, op: 0.92, r: 0.04, tint: [0.75, 0.95, 1.0] },    // obsidiana: negro petróleo, pulido
  NEXUS: { k: 0.1, op: 0.86, r: 0.04, tint: [0.7, 0.85, 1.2] },          // azul profundo, brillante
  WOLFEN: { k: 0.06, op: 0.94, r: 0.32 },                                // casi negro, satinado: agresivo
  RAMA: { k: 0.1, op: 0.9, r: 0.05, m: 0.5, tint: [1.2, 0.95, 0.68] },   // bronce oscuro espejado
  VEGA: { k: 0.1, op: 0.9, r: 0.22 },                                    // grafito satinado
  ILION: { k: 0.1, op: 0.86, r: 0.07, tint: [1.25, 0.9, 0.6] },          // ámbar de forja
  'PRIME-X': { k: 0.08, op: 0.86, r: 0.05 },                             // ahumado neutro, la referencia
};
function smokeGlass(m, ship) {
  const g = GLASS[ship] || { k: 0.14, op: 0.82, r: 0.05 };
  m.color.multiplyScalar(g.k); if (g.tint) m.color.multiply(new THREE.Color(...g.tint));
  m.transparent = true; m.opacity = g.op; m.depthWrite = true; m.roughness = g.r; if (g.m) m.metalness = g.m;
  return m;
}

function toStandard(src, ship) {
  const m = new THREE.MeshStandardMaterial();
  THREE.MeshStandardMaterial.prototype.copy.call(m, src);
  m.name = src.name; m.userData = { ...src.userData };
  if (src.transmission > 0 && !src.userData.canopyGlass) smokeGlass(m, ship);
  return m;
}

export class Ship {
  // model: Object3D con la nave (morro +Z, escala real en metros). def: entrada de FLEET + stats.
  constructor(model, track, def = {}, { player = false, lod = null, mid = null } = {}) {
    this.lodSrc = lod;
    // nivel intermedio (tools/mid.mjs): índices simplificados que comparten los vértices de cada pieza, por su accesor de posición
    this.midIdx = null;
    if (mid) { this.midIdx = new Map(); mid.traverse((o) => { if (o.isMesh && o.geometry.index) this.midIdx.set(o.geometry.attributes.position, o.geometry.index.array); }); }
    this.track = track;
    this.def = def;
    this.name = def.name || 'NAVE';
    this.player = player;
    this.C = { ...CONFIG.ship, ...(def.stats || {}) };
    this.maxHull = 5 + ((def.hull || 4) - 4);   // 4–6 impactos según la escudería (5 la media)
    this.root = new THREE.Group();
    this.body = new THREE.Group();       // recibe balanceo/cabeceo visual
    this.root.add(this.body);
    this.model = new THREE.Group();
    this.model.add(model);
    this.srcNode = model;
    this.model.scale.setScalar(CONFIG.shipScale || 1);
    this.body.add(this.model);
    this.model.updateMatrixWorld(true);

    this.mergeModel();
    if (def.flame) {                           // propulsión con el color de la escudería
      this.ionColor.setRGB(...def.flame);
      for (const m of this.reactorMats) { m.emissive?.copy(this.ionColor); m.color?.copy(this.ionColor); }
      for (const m of this.hoverMats || []) m.emissive?.copy(this.ionColor);   // emisores y filetes con el color de la escudería
    }
    this.analyse();
    this.buildExhaust();
    // daño progresivo: colores base del casco (se ennegrecen con cada impacto)
    this.dmgMats = this.meshes.map((m) => m.material).filter((m) => !this.reactorMats.includes(m) && m.color)
      .map((m) => ({ m, c: m.color.clone(), r: m.roughness ?? 0.5 }));
    if (this.lodMesh) this.dmgMats.push({ m: this.lodMesh.material, c: this.lodMesh.material.color.clone(), r: this.lodMesh.material.roughness });
    this.frame = track.frame();
    this.fwd = new THREE.Vector3();
    this.upv = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.race = null;
    this.reset(0, 0);
    this.updateEngine(0, 0.3);
  }

  // Todas las piezas → una malla por material, en coordenadas locales de la nave.
  mergeModel() {
    const model = this.model;
    const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
    const groups = new Map(); const old = [], midOf = new Map();
    model.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.clone();
      const mi = this.midIdx && this.midIdx.get(o.geometry.attributes.position); if (mi) midOf.set(g, mi);
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', '_rim'].includes(k)) g.deleteAttribute(k);
      for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute) g.setAttribute(k, g.attributes[k].clone());   // ships45_lite trae atributos intercalados: sin esto mergeGeometries falla (gpuType distinto) en móvil/lite
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material).push(g);
      old.push(o);
    });
    model.clear();
    this.meshes = []; this.midMeshes = []; this.midSwap = new Set(); this.mid = false;
    this.reactorMats = [];
    this.ionGeos = [];
    this.ionColor = new THREE.Color(1, 0.2, 0.06);
    // paleta: se apartan las piezas lisas y se funden por cubo (con desgaste / sin desgaste)
    const pal = new Map();
    for (const [mat, geos] of [...groups]) {
      if (!palettable(mat)) continue;
      const wear = !!WEAR[this.name] && !NO_WEAR.test(mat.name);
      if (!pal.has(wear)) pal.set(wear, []);
      for (const g of geos) pal.get(wear).push(paintGeo(g, mat));
      groups.delete(mat);
    }
    for (const [wear, geos] of pal) {
      const geo = mergeGeometries(geos, false);
      const mat = new THREE.MeshStandardMaterial({ name: `${this.name}_PAL${wear ? '_W' : ''}`, vertexColors: true, metalness: 0.5, roughness: 0.5, envMapIntensity: 1.0, side: THREE.DoubleSide, emissive: 0x000000 });
      if (wear) addWear(mat, WEAR[this.name]);
      addPalette(mat);
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true;
      model.add(m); this.meshes.push(m); this.addMid(geos, geo, m, midOf);
    }
    for (let [mat, geos] of groups) {
      let geo = mergeGeometries(geos, false);
      if (LITE && mat.isMeshPhysicalMaterial) mat = toStandard(mat, this.name);   // móvil: sin transmisión/clearcoat (la transmisión obliga a dibujar la escena dos veces)
      else if (mat.isMeshPhysicalMaterial && mat.transmission > 0) {
        // completa: tampoco transmisión. Con una sola cabina transmisiva en pantalla three.js vuelve a dibujar TODA la escena
        // opaca en una textura aparte en cada fotograma: era el doble de coste (y los tirones) cada vez que una de las 12
        // naves con cabina de cristal transmisivo iba cerca, también la del jugador. Cristal ahumado con barniz y reflejos.
        mat = mat.clone(); mat.transmission = 0;
        if (!mat.userData.canopyGlass) smokeGlass(mat, this.name);   // las de máscara siguen opacas (cristal ahumado)
        mat.clearcoat = Math.max(mat.clearcoat, 1); mat.clearcoatRoughness = Math.min(mat.clearcoatRoughness ?? 0.05, 0.05);
      }
      if (POLISH[this.name] && /Meshy/.test(mat.name)) { geo = toCreasedNormals(geo, POLISH[this.name] * Math.PI / 180); geo.setIndex([...Array(geo.attributes.position.count).keys()]); }
      const m = new THREE.Mesh(geo, mat.clone());
      if (WEAR[this.name] && !NO_WEAR.test(mat.name) && m.material.isMeshStandardMaterial) addWear(m.material, WEAR[this.name]);
      if (mat.userData.canopyCut) addCanopy(m.material, mat.userData.canopyCut, false);
      if (mat.userData.canopyGlass) {
        const cfg = { ...mat.userData.canopyGlass, ...(CANOPY_ALPHA[mat.name] ? { alpha: CANOPY_ALPHA[mat.name] } : {}) };
        addCanopy(m.material, cfg, true);
        Object.assign(m.material, { roughness: 0.06, depthWrite: true });
        if (cfg.alpha) {
          // cristal con transparencia normal (sin transmisión): la transmisión, sobre una cabina hueca, mostraba
          // el casco de detrás refractado y parpadeando. Una sola cara: sin pelea entre la cara interior y la exterior.
          Object.assign(m.material, { transparent: true, depthWrite: false, side: THREE.FrontSide });
          if (m.material.isMeshPhysicalMaterial) { m.material.transmission = 0; m.material.clearcoat = 1; m.material.clearcoatRoughness = 0.05; }
          m.renderOrder = 2;
        } else if (m.material.isMeshPhysicalMaterial) { m.material.transmission = 0; m.material.clearcoat = 1; m.material.clearcoatRoughness = 0.05; }   // sin transmisión: ver arriba
      }
      m.castShadow = true; m.receiveShadow = true;
      m.material.envMapIntensity = 1.0;
      if (!(mat.userData.canopyGlass && CANOPY_ALPHA[mat.name])) m.material.side = THREE.DoubleSide;        // interiores de toberas y tomas visibles
      if (/_Hover/.test(mat.name)) this.hoverMats = [...(this.hoverMats || []), m.material];
      if (/Halo/.test(mat.name)) {   // halo de suspensor: luz aditiva, sin sombra ni profundidad
        Object.assign(m.material, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
        m.castShadow = false; m.receiveShadow = false; m.renderOrder = 3;
      }
      if (ION_RE.test(mat.name)) {
        this.reactorMats.push(m.material);
        this.ionGeos.push(geo);
        if (m.material.emissive) this.ionColor.copy(m.material.emissive);
      }
      model.add(m);
      this.meshes.push(m);
      if (!(POLISH[this.name] && /Meshy/.test(mat.name))) this.addMid(geos, geo, m, midOf);
    }
    this.buildLod(model);
  }

  // Gemela intermedia de una malla fundida: mismos atributos (mismo búfer en la GPU) y mismo material, otro índice.
  // Las piezas sin índice simplificado entran con su índice completo.
  addMid(geos, merged, full, midOf) {
    if (!geos.some((g) => midOf.has(g))) return;
    let n = 0; for (const g of geos) n += (midOf.get(g) || g.index.array).length;
    const idx = new Uint32Array(n); let off = 0, k = 0;
    for (const g of geos) { const src = midOf.get(g) || g.index.array; for (let i = 0; i < src.length; i++) idx[k++] = src[i] + off; off += g.attributes.position.count; }
    const mg = new THREE.BufferGeometry();
    for (const a in merged.attributes) mg.setAttribute(a, merged.attributes[a]);
    mg.setIndex(new THREE.BufferAttribute(idx, 1));
    if (!merged.boundingSphere) merged.computeBoundingSphere();
    mg.boundingSphere = merged.boundingSphere.clone();
    const mm = new THREE.Mesh(mg, full.material);
    Object.assign(mm, { visible: false, castShadow: false, receiveShadow: full.receiveShadow, renderOrder: full.renderOrder, name: full.name + '_mid' });
    mm.userData.lod = true; mm.userData.mid = true;   // el hangar descarta los niveles reducidos
    full.parent.add(mm);
    this.midMeshes.push(mm); this.midSwap.add(full);
  }

  // LOD: malla única con color en vértices (~1,8k triángulos, 1 draw call) para cuando la nave está lejos.
  buildLod(model) {
    this.lodMesh = null; this.far = false;
    const src = this.lodSrc; if (!src?.geometry) return;
    const n = this.srcNode; n.updateMatrix();
    const geo = src.geometry.clone();
    geo.applyMatrix4(n.matrix);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'color'].includes(k)) geo.deleteAttribute(k);
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.15, roughness: 0.48, name: this.name + '_LOD', envMapIntensity: 1.0 });   // menos metal: con 0,35 las naves claras salían grises y azuladas frente a la completa
    const m = new THREE.Mesh(geo, mat);
    m.name = this.name + '_lod'; m.userData.lod = true; m.visible = false; m.castShadow = true;
    model.add(m);
    this.lodMesh = m;
  }

  // lejos → proxy; cerca → modelo completo (con histéresis para que no parpadee en el umbral)
  setFar(far) {
    if (!this.lodMesh || far === this.far) return;
    this.far = far;
    this.lodMesh.visible = far || this.shadowProxy;
    this.applyVis();
    this.applyProxy();
  }

  // nivel intermedio: las piezas con gemela simplificada se cambian por ella (las pequeñas siguen igual)
  setMid(on) {
    if (!this.midMeshes || !this.midMeshes.length || on === this.mid) return;
    this.mid = on; this.applyVis();
  }
  applyVis() {
    const mid = this.mid && !this.far;
    for (const m of this.meshes) m.visible = !this.far && !(mid && this.midSwap.has(m));
    for (const m of this.midMeshes || []) m.visible = mid;
  }

  // Sombra por la malla ligera: el modelo completo deja de proyectar sombra y la proyecta el LOD, que en la imagen
  // no pinta nada (material sin color ni profundidad). El mapa de sombras dibuja ~1,8k triángulos en vez de 60–140k.
  setShadowProxy(on) {
    if (!this.lodMesh || on === this.shadowProxy) return;
    this.shadowProxy = on;
    for (const m of this.meshes) if (m.userData.casts === undefined) m.userData.casts = m.castShadow;
    for (const m of this.meshes) m.castShadow = on ? false : m.userData.casts;
    this.lodMesh.visible = this.far || on;
    this.applyProxy();
  }
  applyProxy() {
    if (!this.lodMesh) return;
    if (!this.lodMat) this.lodMat = this.lodMesh.material;
    this.lodMesh.material = this.shadowProxy && !this.far ? SHADOW_ONLY : this.lodMat;
  }

  // efectos de motor por distancia: 2 llama, penacho y destello · 1 solo el destello · 0 nada
  setFx(level) { if (level === this.fxLevel) return; this.fxLevel = level; this.applyFx(); }
  applyFx() {
    const on = !this.out, L = this.fxLevel ?? 2;
    for (const e of this.exhausts) e.visible = on && L >= 2;
    for (const e of this.plumes) e.visible = on && L >= 2;
    for (const e of this.sails || []) e.visible = on && L >= 2;
    for (const e of this.halos) e.visible = on && L >= 1;
  }

  analyse() {
    const box = new THREE.Box3(); this.model.updateMatrixWorld(true);
    for (const m of this.meshes) if (!/Halo/.test(m.material.name)) box.expandByObject(m);   // los halos de luz no cuentan como casco
    this.size = box.getSize(new THREE.Vector3());
    this.bottom = box.min.y - this.model.getWorldPosition(_v).y;
    this.length = this.size.z;
    this.halfWidthGeo = this.size.x / 2;

    // Toberas: discos de material Ion. Si hay hueco en x = 0 → dos toberas; si no, una central.
    const pts = [];
    for (const g of this.ionGeos) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(p, i));
    }
    this.nozzles = [];
    const cluster = (arr) => {
      const c = new THREE.Vector3(); let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity;
      for (const p of arr) { c.add(p); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); minZ = Math.min(minZ, p.z); }
      c.divideScalar(arr.length); c.z = minZ;
      return { pos: c, r: Math.max(0.08, Math.max(maxX - minX, maxY - minY) / 2) };
    };
    if (pts.length) {
      // grupos de vértices próximos (≤ 0,1 m) = una tobera cada uno; admite 1, 2 o más motores
      const par = pts.map((_, i) => i), find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[i].distanceToSquared(pts[j]) < 0.1 * 0.1) par[find(i)] = find(j);
      const groups = new Map(); pts.forEach((p, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p); });
      for (const g of groups.values()) if (g.length >= 3) this.nozzles.push(cluster(g));
      if (!this.nozzles.length) this.nozzles.push(cluster(pts));
      for (const n of this.nozzles) n.r = Math.min(n.r, 0.38);
    } else {
      this.nozzles.push({ pos: new THREE.Vector3(0, 0.1, -this.length / 2), r: 0.2 });
    }
    // que la llama y el halo nazcan fuera del casco: detrás del punto más retrasado del casco a la altura de cada tobera.
    // Naves ventrales (def.ventral): las toberas miran al suelo; la llama sale hacia abajo y atrás desde los bajos.
    for (const n of this.nozzles) {
      if (this.def.ventral) { n.dir = new THREE.Vector3(0, -0.55, -1).normalize(); n.pos.y -= 0.02; continue; }
      let zMin = n.pos.z;
      for (const m of this.meshes) {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - n.pos.x) < n.r + 0.12 && Math.abs(p.getY(i) - n.pos.y) < n.r + 0.12) zMin = Math.min(zMin, p.getZ(i));
      }
      n.pos.z = zMin - 0.04;
    }

    // Puntas de ala: vértices extremos en x (para las estelas)
    let maxP = null, minP = null;
    for (const m of this.meshes) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        if (!maxP || x > maxP.x) maxP = new THREE.Vector3().fromBufferAttribute(p, i);
        if (!minP || x < minP.x) minP = new THREE.Vector3().fromBufferAttribute(p, i);
      }
    }
    this.tips = [maxP, minP];

    // Puntos bajos del casco (mín. y por franjas en x y en z): para que alas y morro no atraviesen el tablero
    const NB = 20, bx = new Map(), bz = new Map();
    const mn = new THREE.Box3(); for (const m of this.meshes) { m.geometry.computeBoundingBox(); mn.union(m.geometry.boundingBox); }
    for (const m of this.meshes) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const ix = Math.floor((x - mn.min.x) / (mn.max.x - mn.min.x + 1e-6) * NB), iz = Math.floor((z - mn.min.z) / (mn.max.z - mn.min.z + 1e-6) * NB);
        if (!bx.has(ix) || y < bx.get(ix).y) bx.set(ix, new THREE.Vector3(x, y, z));
        if (!bz.has(iz) || y < bz.get(iz).y) bz.set(iz, new THREE.Vector3(x, y, z));
      }
    }
    this.lowPts = [...bx.values(), ...bz.values(), maxP, minP];
  }

  buildExhaust() {
    // Por tobera: núcleo blanco-caliente con diamantes de choque + penacho exterior del color de la escudería + halo
    // base en la tobera (z = 0) y punta hacia −Z (atrás), con vL = −z de 0 a 1 a lo largo de la llama.
    // Antes la traslación iba al revés: el cono crecía hacia +Z, es decir, HACIA DELANTE, metido en el casco; solo asomaba
    // por el morro en el boost (los «cilindros del frontal» que parpadeaban) y el sombreado a lo largo no funcionaba (vL ≤ 0).
    const geo = new THREE.ConeGeometry(1, 1, 24, 1, true);
    geo.translate(0, 0.5, 0);
    geo.rotateX(-Math.PI / 2);
    const hot = this.ionColor.clone();
    const mx = Math.max(hot.r, hot.g, hot.b, 1e-3); hot.multiplyScalar(1 / mx);
    this.flame = hot;
    const mk = (outer) => new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { uPower: { value: 0 }, uTime: { value: Math.random() * 10 }, uBoost: { value: 0 }, uHot: { value: hot }, uOuter: { value: +outer } },
      vertexShader: /* glsl */`
        #include <common>
        #include <logdepthbuf_pars_vertex>
        varying float vL; varying vec3 vN; varying vec3 vV; varying float vD; varying float vU;
        void main(){ vL = -position.z; vU = uv.x; vec4 mv = modelViewMatrix * vec4(position,1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vD = -mv.z;
          gl_Position = projectionMatrix * mv;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */`
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float uPower, uTime, uBoost, uOuter; uniform vec3 uHot; varying float vL; varying vec3 vN; varying vec3 vV; varying float vD; varying float vU;
        void main(){
          #include <logdepthbuf_fragment>
          float facing = abs(dot(normalize(vN), vV));
          float L = clamp(vL, 0.0, 1.0);
          float flick = 0.93 + 0.07 * sin(uTime * 14.0 + vL * 9.0) * sin(uTime * 8.0);   // lento: sin estroboscopia a 30 fps
          vec3 c;
          if (uOuter > 1.5) {
            // vela de iones (AKO): lámina abierta en abanico; filos más vivos, nervios a lo largo y cola que se desvanece
            float edge = pow(abs(cos(vU * 6.2831853)), 6.0);                       // los dos filos del abanico aplanado
            float ribs = 0.55 + 0.45 * pow(abs(sin(vU * 6.2831853 * 6.0)), 2.0);   // nervios de la vela
            float wave = 0.75 + 0.25 * sin(vL * 6.0 - uTime * 9.0 + vU * 12.0);
            float fade = smoothstep(0.0, 0.08, L) * pow(max(1.0 - L, 0.0), 1.6);
            c = uHot * fade * (0.35 + 0.65 * edge) * ribs * wave * 0.42;
          } else if (uOuter > 0.5) {
            float body = pow(facing, 1.5) * pow(max(1.0 - L, 0.0), 2.6);
            float tongue = smoothstep(0.0, 0.15, L) * (0.6 + 0.4 * sin(vL * 9.0 - uTime * 24.0));
            c = uHot * body * (0.55 + 0.45 * tongue) * 0.3;
          } else {
            float core = pow(facing, 1.8) * pow(max(1.0 - L, 0.0), 2.6);
            float diamonds = 0.65 + 0.35 * pow(abs(sin(L * 16.0 - uTime * 3.0)), 3.0);
            c = mix(uHot, vec3(1.0, 0.97, 0.92), (1.0 - L) * 0.6) * core * diamonds * 0.85;
          }
          c = mix(c, c * 1.15, uBoost);   // brillos calibrados con la llama ya fuera del casco (dic. 2026): los de antes deslumbraban
          // cerca de la cámara la llama se apaga: el penacho largo de las toberas altas (AKO) llegaba hasta la cámara de
          // persecución y el plano cercano lo cortaba en «cilindros de luz» que parpadeaban con el vaivén de la cámara
          c *= smoothstep(1.5, 5.0, vD);
          gl_FragColor = vec4(c * flick * uPower, 1.0);
        }`,
    });
    this.exhaustMat = mk(false);
    this.plumeMat = mk(true);
    const halo = document.createElement('canvas'); halo.width = halo.height = 64;
    const hg = halo.getContext('2d'); const gr = hg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    hg.fillStyle = gr; hg.fillRect(0, 0, 64, 64);
    this.haloMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), color: hot.clone().multiplyScalar(1.1), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
    this.exhausts = []; this.plumes = []; this.halos = []; this.sails = [];
    // def.sail (AKO): además de la llama, una vela de iones por tobera: abanico de luz plano que se abre hacia atrás,
    // orientado hacia fuera desde el eje de la nave (con cuatro toberas forma una X luminosa)
    let sailGeo = null, cy = 0;
    if (this.def.sail) {
      this.sailMat = mk(2);
      sailGeo = new THREE.CylinderGeometry(1, 0.12, 1, 32, 6, true); sailGeo.translate(0, 0.5, 0); sailGeo.rotateX(-Math.PI / 2);   // estrecha en la tobera, abierta atrás
      cy = this.nozzles.reduce((a, n) => a + n.pos.y, 0) / this.nozzles.length;
    }
    for (const n of this.nozzles) {
      const core = new THREE.Mesh(geo, this.exhaustMat); core.position.copy(n.pos); core.userData.r = n.r; core.frustumCulled = false;
      const plume = new THREE.Mesh(geo, this.plumeMat); plume.position.copy(n.pos); plume.userData.r = n.r; plume.frustumCulled = false; plume.renderOrder = 2;
      const h = new THREE.Sprite(this.haloMat); h.position.copy(n.pos).add(n.dir ? n.dir.clone().multiplyScalar(0.05) : new THREE.Vector3(0, 0, -0.05)); h.userData.r = n.r;
      if (n.dir) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), n.dir); core.quaternion.copy(q); plume.quaternion.copy(q); }
      this.model.add(core, plume, h);
      this.exhausts.push(core); this.plumes.push(plume); this.halos.push(h);
      if (sailGeo) {
        const sl = new THREE.Mesh(sailGeo, this.sailMat); sl.position.copy(n.pos); sl.userData.r = n.r; sl.frustumCulled = false; sl.renderOrder = 3;
        sl.rotation.z = Math.atan2(n.pos.y - cy, n.pos.x || 1e-3);                 // ancho del abanico hacia fuera del eje
        this.model.add(sl); this.sails.push(sl);
      }
    }
    // Solo la nave del jugador lleva luz puntual (cada luz extra encarece todos los materiales).
    if (this.player) this.addEngineLight();
  }

  // Las luces de la nave del jugador cuelgan de un soporte aparte, siempre visible, que copia la postura del modelo.
  // Si colgaran del modelo, cada vez que este se oculta (el parpadeo de invulnerabilidad tras un golpe, 12 veces por
  // segundo) cambiaría el número de luces de la escena y three.js tendría que recompilar o reasignar el shader de
  // TODOS los materiales: un tirón en cada golpe. Encender y apagar se hace con la intensidad, nunca con «visible».
  addEngineLight() {
    if (this.engineLight) return;
    this.lightRig = new THREE.Object3D(); this.lightRig.name = 'lightRig';
    (this.model.parent || this.root).add(this.lightRig);
    this.engineLight = new THREE.PointLight(this.ionColor.clone(), 0, 14, 2);
    if (this.def.ventral) this.engineLight.position.set(0, this.nozzles[0].pos.y - 0.4, this.nozzles.reduce((a, n) => a + n.pos.z, 0) / this.nozzles.length - 0.8);   // bajo la nave: ilumina la pista
    else this.engineLight.position.set(0, 0.3, this.nozzles[0].pos.z - 0.6);
    this.lightRig.add(this.engineLight);
    this.syncLights();
  }
  removeEngineLight() {
    if (!this.engineLight) return;
    if (this.headLight) { this.lightRig.remove(this.headLight, this.headLight.target); this.headLight.dispose?.(); this.headLight = null; }
    this.lightRig.remove(this.engineLight); this.engineLight.dispose?.(); this.engineLight = null;
    this.lightRig.parent?.remove(this.lightRig); this.lightRig = null;
  }
  // crea o retira el foco frontal según el circuito (se llama también en el calentamiento, antes de compilar)
  syncLights() {
    if (!this.engineLight) return;
    const dark = !!CONFIG.headlight;
    if (dark && !this.headLight) {
      this.headLight = new THREE.SpotLight(0xfff1e0, 90, 260, 0.42, 0.5, 1.1);
      this.headLight.position.set(0, this.size.y * 0.6, this.length * 0.35); this.headLight.target.position.set(0, -1.5, 60);
      this.lightRig.add(this.headLight, this.headLight.target);
    } else if (!dark && this.headLight) { this.lightRig.remove(this.headLight, this.headLight.target); this.headLight.dispose?.(); this.headLight = null; }
    this.lightRig.position.copy(this.model.position); this.lightRig.quaternion.copy(this.model.quaternion); this.lightRig.scale.copy(this.model.scale);
  }

  reset(s, x = 0) {
    this.leaveBranch(); this._ps = undefined; this.sunk = false; this.fallLethal = false; this.routeEvent = null;
    this.s = this.track.wrap(s);
    this.x = x; this.psi = 0; this.phi = 0; this.v = 0; this.omega = 0;
    this.h = this.C.hover; this.hv = 0;
    this.roll = 0; this.pitch = 0; this.yawVis = 0;
    this.boost = 1; this.boosting = false; this.boostKick = 0; this.mega = 0;
    this.throttle = 0; this.push = 0; this.accel = 0;
    this.distance = 0;
    this.wallHit = 0; this.scraping = 0; this.bump = 0;
    this.ammo = 0; this.heavy = 0; this.spin = 0; this.stun = 0; this.qtRec = 0; this.gripLoss = 0; this.fall = 0; this.inGap = false; this.airLoose = 0; this.fallEvent = null; this.lift = 0; this.kv = 0; this.susp = 0; this.suspV = 0; this.wasAir = false; this.landEvent = 0;
    this.qt = 0; this.qtDir = 0; this.qtCool = 0; this.power = 0.2;
    this.hull = this.maxHull; this.dead = 0; this.invuln = 0; this.draft = 0;
    this.out = false; this.outAt = 0; this.deckScrape = 0; this.scrapeT = 0;
    this.root.visible = true;
    if (this.dmgMats) this.setDamage();
    this.t = Math.random() * 5;
    this.updateTransform();
  }

  // input: {throttle, brake, steer(-1..1, + = derecha), abL, abR, boost}
  update(dt, input, locked = false) {
    const C = this.C;
    this.t += dt;
    // eliminada: restos que se arrastran hasta pararse y quedan tendidos en la pista
    if (this.out) { if (!this.sunk) this.wreckUpdate(dt); return; }
    if (this.fall > 0) { this.fallUpdate(dt); return; }
    if (this._ps === undefined) this._ps = this.s;
    if (this.invuln > 0) { this.invuln = Math.max(0, this.invuln - dt); this.model.visible = this.invuln === 0 || Math.floor(this.invuln * 12) % 2 === 0; }
    let tr = this.track;
    tr.sample(this.s, this.frame);
    const k = this.frame.kappa;
    const vPrev = this.v;

    this.stun = Math.max(0, this.stun - dt);
    const ctl = locked || this.stun > 0;
    const thr = ctl ? 0 : input.throttle;
    const brk = ctl ? 0 : input.brake;
    const abL = ctl ? 0 : input.abL, abR = ctl ? 0 : input.abR;
    const ab = Math.max(abL, abR);
    this.throttle += (thr - this.throttle) * Math.min(1, dt * 6);
    // el empuje no llega al instante: las turbinas pesadas tardan en coger carga; al soltar, cae el doble de rápido
    this.push += (thr - this.push) * Math.min(1, dt * (thr < this.push ? 2 : 1) * (C.spool || 9));

    // Boost
    this.boosting = !ctl && input.boost && this.boost > 0.02 && thr > 0.1;
    if (this.boosting) this.boost = Math.max(0, this.boost - C.boostDrain * dt);
    else this.boost = Math.min(1, this.boost + C.boostRegen * dt);
    this.boostKick = Math.max(0, this.boostKick - dt);
    // Mega turbo (esfera azul): unos segundos de empuje propio, pise o no el acelerador, con la punta muy por encima de la del boost
    this.mega = ctl ? 0 : Math.max(0, this.mega - dt);
    const MG = this.mega > 0 ? CONFIG.mega : null;
    const megaK = MG ? Math.min(1, this.mega / 0.5) : 0;                       // se apaga en el último medio segundo
    const boostOn = this.boosting || this.boostKick > 0 || !!MG;
    const dr = CONFIG.draft;
    if (!MG) this.megaX = 1;
    const mx = this.megaX || 1;                                                  // turbo doble (HELIX): el empuje del mega, multiplicado
    const vmax = ((boostOn ? C.vmaxBoost : C.vmax) + (MG ? MG.vmax * megaK * mx : 0)) * (1 + dr.vmax * this.draft) * (1 - 0.1 * this.dmg);   // tocada: pierde punta

    // Velocidad longitudinal
    const slip = Math.abs(Math.sin(this.psi - this.phi));
    let a = this.push * C.accel * (1 + dr.accel * this.draft) * Math.max(0, 1 - this.v / vmax) * (1 + (boostOn ? C.boostAccel / C.accel : 0));
    if (MG) a += MG.accel * megaK * mx * Math.max(0, 1 - this.v / vmax);
    if (this.v > vmax) a -= (this.v - vmax) * 0.8;
    a -= brk * C.brake;
    a -= (thr < 0.05 ? C.coastDrag : 0.01) * this.v;
    a -= ab * C.airbrakeDrag * this.v;
    a -= (C.slideDrag || 0) * slip * this.v;                         // derrape: el morro cruzado frena
    // Gravedad de giro (HELIX, anillo en rotación): Coriolis suavizado. A favor del giro la nave pesa más y se pega;
    // a contragiro pesa menos, flota más alta y se despega antes en las crestas. gw = peso relativo (1 = normal).
    if (tr.spin) {
      const S = tr.spin, r = S.dir(this.root.position, _sp), vt = this.velocity.dot(_sp);
      const gwT = THREE.MathUtils.clamp(1 + S.k * 2 * vt / (S.w * r), 0.55, 1.45);
      this.gw = (this.gw ?? 1) + (gwT - (this.gw ?? 1)) * Math.min(1, dt * 3);
    } else this.gw = 1;
    a -= (this.frame.gy ?? this.frame.tan.y) * 9.81 * 0.5 * (CONFIG.slopeG ?? 1) * (C.slopeK || 1) * this.gw;      // la pendiente cuenta: se gana en bajada, se pierde en subida (TRITON: baja gravedad)
    // Paredes (CERES TRANSIT): en pendientes extremas el imán solo sujeta con velocidad. Por debajo del umbral
    // la nave se despega, pierde empuje y la pendiente pesa el doble; nunca se queda clavada (el empuje gana).
    this.gripLoss = 0;
    const WG = CONFIG.wallGrip;
    if (WG && this.frame.tan.y > WG.slope && tr.gapAt(this.s) < 0) {
      const short = THREE.MathUtils.clamp(1 - this.v / WG.v, 0, 1);
      if (short > 0) {
        this.gripLoss = short;
        a -= this.frame.tan.y * 9.81 * 1.6 * short + thr * C.accel * 0.45 * short * Math.max(0, 1 - this.v / vmax);
      }
    }
    this.v = locked ? 0 : Math.max(0, this.v + a * dt);
    this.accel = (this.v - vPrev) / Math.max(dt, 1e-4);

    // Giro asistido (doble toque): ~0,45 s de trazada cerrada que lee la curva, sin tirón.
    // Después, 0,4 s de recuperación que endereza la nave para no cruzarse al muro contrario.
    this.qtCool = Math.max(0, this.qtCool - dt);
    const wasQt = this.qt > 0;
    this.qt = Math.max(0, this.qt - dt);
    if (wasQt && this.qt === 0) this.qtRec = 0.4;
    this.qtRec = Math.max(0, (this.qtRec || 0) - dt);
    if (input.quick && !ctl && this.qtCool <= 0 && this.v > 15) {
      this.qt = QT; this.qtRec = 0; this.qtDir = input.quick; this.qtCool = 0.8;
      this.v *= 0.996;
      this.quickEvent = true;
    }

    // Giro
    const sp = Math.min(1, this.v / C.vmax);
    const A = (this.assist || 0) * (!!CONFIG.fallOff && tr.gapAt(this.s) >= 0 ? 0 : 1);
    const rate = (C.turnLow + (C.turnHigh - C.turnLow) * sp) * (C.turnMult || 1) * (1 + 0.45 * A * sp);
    // Saltos con caída (fallOff): en el aire no hay muros ni ayudas; el mando pierde autoridad
    const air = !!CONFIG.fallOff && tr.gapAt(this.s) >= 0;
    if (air && !this.airStart) {               // despegue: la IA a veces sale torcida
      this.airStart = true;
      if (!this.player && Math.random() < (this.fallRisk || 0)) { this.airLoose = (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.08); this.phi += this.airLoose; this.psi += this.airLoose; }
    }
    if (!air) this.airStart = false;
    const steer = ctl || (air && this.airLoose) ? 0 : input.steer * (air ? 0.55 : 1);
    const moving = Math.min(1, this.v / 8);
    const denom = Math.max(0.35, 1 + k * this.x);
    const sdot = this.v * Math.cos(this.phi) / denom;
    let target = (-steer * rate - abR * C.airbrakeTurn + abL * C.airbrakeTurn) * moving;
    if (A > 0) {
      target += A * 0.75 * k * sdot;                          // la nave "lee" la curva
      if (Math.abs(steer) < 0.1 && ab < 0.1) target -= A * 1.8 * this.psi;   // se realinea sola al soltar
    }
    // Giro brusco = ráfaga de pilotaje asistido: durante ~0,5 s la nave traza sola hacia el lado pedido
    // (lee la curva, apunta a una línea a un 40 % del muro) con más autoridad de giro y agarre que la normal,
    // y devuelve el control suavemente. Así ayuda en la curva sin cruzar la nave al muro contrario.
    const qtOn = this.qt > 0;
    const qtW = qtOn ? Math.min(1, (1 - this.qt / QT) * 5) : this.qtRec > 0 ? this.qtRec / 0.4 : 0;
    if (qtW > 0) {
      const Ld = 16 + this.v * 0.32;
      const half = C.wallAt * tr.wAt(this.s + Ld) - this.halfWidthGeo - 1;
      const xt = this.qtDir * half * 0.4;
      const phiDes = Math.atan2(this.x - xt, Ld);
      tr.sample(this.s + this.v * 0.1, this.frame);
      const kA = this.frame.kappa;
      tr.sample(this.s, this.frame);
      const wDes = THREE.MathUtils.clamp(kA * sdot + 3.2 * (phiDes - this.psi) + 1.6 * (phiDes - this.phi), -3.2, 3.2);
      target += (wDes - target) * qtW;
    }
    // Seguro de muro: si en ~0,55 s va a tocar el guardarraíl, gira hacia dentro (asistencia y giro brusco)
    const guard = (!!CONFIG.fallOff && tr.gapAt(this.s) >= 0) ? 0 : Math.max(A * 0.7, qtOn || this.qtRec > 0 ? 1 : 0);
    const flyW = tr.flightAt ? tr.flightAt(this.s) : 0;
    const limW = Math.max(C.wallAt * tr.wAt(this.s) - this.halfWidthGeo * 0.85, flyW * (tr.flightR || 26) * 1.92);
    this.flyW = flyW;
    if (guard > 0) {
      const xp = this.x - this.v * Math.sin(this.phi) * 0.55;
      const over = Math.abs(xp) - (limW - Math.min(2.2, limW * 0.3));   // en un tablero estrecho (viaducto de ÍO) el margen se escala: si no, el seguro zigzaguea
      if (over > 0) target += Math.sign(xp) * Math.min(2.4, over * 0.35) * guard;
    }
    this.omega += (target - this.omega) * Math.min(1, dt * (qtOn ? 12 : C.turnResponse));

    // Avance en coordenadas de Frenet
    this.psi += (this.omega - k * sdot) * dt;
    const grip = (ab > 0.1 ? C.gripAirbrake : C.grip) * (qtOn ? 2.2 : this.qtRec > 0 ? 1.6 : 1) * (0.8 + 0.2 * (this.gw ?? 1));   // HELIX: ligera agarra algo menos
    this.phi += (this.psi - this.phi) * Math.min(1, dt * grip) - k * sdot * dt;
    this.psi = THREE.MathUtils.clamp(this.psi, -1.6, 1.6);
    this.phi = THREE.MathUtils.clamp(this.phi, -1.6, 1.6);
    const ds = sdot * dt * (tr.ratio || 1);               // en un ramal, s avanza en la medida de la ruta principal
    this.s = tr.wrap(this.s + ds);
    // cambio de ruta (ÍO) justo al cruzar sA/sB, antes de muros y divisoria
    { const was = tr; this.routeStep(); tr = this.track; if (tr !== was) tr.sample(this.s, this.frame); }
    this.distance += ds;
    this.x += -this.v * Math.sin(this.phi) * dt;

    // Guardarraíles (la pista se ensancha en algunas curvas: wAt)
    this.wallHit = 0;
    this.scraping = Math.max(0, this.scraping - dt * 4);
    const lim = limW;
    // aterrizaje: fuera del tablero → caída al vacío; en el borde, roce contra el muro
    const airNow = !!CONFIG.fallOff && tr.gapAt(this.s) >= 0;
    if (this.inGap && !airNow && Math.abs(this.x) > (C.wallAt + 1.0) * tr.wAt(this.s) + this.halfWidthGeo * 0.3) { this.inGap = false; this.startFall(); return; }
    // salto de un desvío (ÍO), en pleno vuelo y ya muy fuera del ancho de la recepción: no hay nada debajo, cae ya (antes seguía flotando a la
    // altura del tablero hasta el final del salto)
    if (airNow && tr.isBranch && Math.abs(this.x) > (C.wallAt + 1.0) * tr.wAt(this.s) + this.halfWidthGeo * 0.3 + 6) { this.inGap = false; this.startFall(); return; }
    // salto con roca alrededor (CERES): en el aire y fuera del ancho del tablero, si la nave entra en un asteroide se estrella
    // (antes lo atravesaba y aparecía dentro de la geoda, en la hélice del doble giro)
    if (airNow && tr.rockAt && Math.abs(this.x) > C.wallAt * tr.wAt(this.s) + this.halfWidthGeo * 0.5) {
      if (tr.rockAt(this.root.position)) { this.crashRock(); return; }
    }
    // tablero sin guardarraíles (viaducto de ÍO): salirse del borde es caer
    const openEdge = !airNow && !!tr.openAt && tr.openAt(this.s, this.x);
    if (openEdge && Math.abs(this.x) > (C.wallAt + 0.6) * tr.wAt(this.s) + this.halfWidthGeo * 0.2) { this.startFall(); return; }
    this.inGap = airNow; if (!airNow) this.airLoose = 0;
    if (openEdge) { /* sin muro */ }
    else if (!airNow && flyW > 0.5 && Math.abs(this.x) > lim) {
      // vuelo libre: las bandas exteriores no son muros; rozarlas frena y saca chispas
      this.x = Math.sign(this.x) * lim; this.scraping = 1; this.v *= 1 - 0.5 * dt; this.phi *= 0.6; this.psi *= 0.8;
    } else if (!airNow && Math.abs(this.x) > lim) {
      const side = Math.sign(this.x);
      this.x = side * lim;
      const into = Math.abs(Math.sin(this.phi));
      if (into > 0.09) {
        this.wallHit = this.v * into;
        this.v *= 1 - THREE.MathUtils.clamp((0.1 + into * 0.9) * C.wallLoss * (1 - 0.6 * A) / Math.sqrt(C.mass), 0, 0.6);
        this.phi *= A > 0 ? -0.1 : -0.3;
        this.psi *= 0.45;
        this.omega = side * 0.6;
      } else {
        this.scraping = 1;
        this.v *= 1 - (0.55 - 0.25 * A) * dt;
        this.phi *= 0.5;
      }
    }

    // Divisoria de un desvío (ÍO): una vez elegida la ruta, el morro no deja cruzar al otro carril
    const dv = !airNow && tr.dividerAt ? tr.dividerAt(this.s) : null;
    if (dv) {
      const lx = dv.x - dv.side * this.halfWidthGeo * 0.85;
      if (dv.side * (this.x - lx) > 0) {
        this.x = lx; const into = Math.abs(Math.sin(this.phi));
        if (into > 0.09) { this.wallHit = this.v * into; this.v *= 1 - THREE.MathUtils.clamp((0.1 + into * 0.9) * C.wallLoss * (1 - 0.6 * A) / Math.sqrt(C.mass), 0, 0.6); this.phi *= -0.2; this.psi *= 0.45; }
        else { this.scraping = 1; this.v *= 1 - (0.55 - 0.25 * A) * dt; this.phi *= 0.5; }
      }
    }

    // Levitación magnética: el tablero atrae la nave. En los valles la aplasta (se comprime el colchón),
    // en las crestas el imán no alcanza a curvar la trayectoria y la nave se separa y vuelve a caer.
    const w = Math.PI * 2 * C.bobHz;
    const kv = tr.kvAt(this.s);                           // curvatura vertical: < 0 cresta, > 0 valle
    const hMax = CONFIG.hoverMax || 5;
    const gwL = this.gw ?? 1;
    const lift = THREE.MathUtils.clamp(-kv * this.v * this.v * 0.02 * (C.liftK || 1) * (kv < 0 ? 1 / gwL : gwL), -0.55 * C.hover, hMax - C.hover - 0.4);
    this.lift = lift;
    const hTarget = C.hover + lift + (this.gripLoss || 0) * 2.6 + (1 - gwL) * 0.9 + Math.sin(this.t * w) * C.bob + Math.sin(this.t * w * 2.2) * C.bob * 0.35 * sp;
    // muelle no lineal: más duro cerca del tablero (colchón), más blando arriba (imán que tira de vuelta)
    const dh = hTarget - this.h;
    const stiff = (dh > 0 ? 90 : 38 + 22 * Math.min(1, -dh)) / C.mass;
    this.hv += (dh * stiff - this.hv * 8 / Math.sqrt(C.mass)) * dt;
    if (this.wallHit > 4) this.hv += Math.min(3, this.wallHit * 0.05 / C.mass);
    this.h = THREE.MathUtils.clamp(this.h + this.hv * dt, 0.35, hMax);
    this.kv = kv;
    this.bump = Math.max(0, this.bump - dt * 3);

    // Suspensión visual: el colchón magnético se comprime en valles y al aterrizar, y rebota
    const inAir = tr.jumpLift(this.s, this.v) > 0.05;
    if (this.wasAir && !inAir) { const imp = Math.min(7, 2 + this.v * 0.035); this.suspV -= imp; this.landEvent = Math.min(1.2, 0.35 + this.v * 0.004); }
    this.wasAir = inAir;
    const aV = inAir ? 0 : THREE.MathUtils.clamp(kv * this.v * this.v, -60, 60);   // aceleración vertical de la rasante
    const Ks = 70 / C.mass, Ds = 6.5 / Math.sqrt(C.mass);
    this.suspV += (-Ks * this.susp - Ds * this.suspV - aV * 0.4 + (inAir ? Ks * 0.22 : 0)) * dt;
    this.susp = THREE.MathUtils.clamp(this.susp + this.suspV * dt, -0.6, 0.45);

    // Actitud visual
    const rollT = Math.sin(this.t * 17) * this.suspV * 0.012 + (this.dmg > 0.7 ? Math.sin(this.t * 7.3) * 0.06 * this.dmg : 0) - this.omega * C.lean + (abR - abL) * 0.12 * sp + (qtOn ? this.qtDir * 0.4 : 0);
    this.roll += (rollT - this.roll) * Math.min(1, dt * 5 / Math.sqrt(C.mass));
    const pitchT = -THREE.MathUtils.clamp(this.accel * 0.0025 * C.pitchK, -0.09, 0.09) + this.hv * 0.02
      + THREE.MathUtils.clamp(-kv * this.v * 0.3, -0.07, 0.07)
      + THREE.MathUtils.clamp(-this.suspV * 0.018, -0.08, 0.08);   // morro arriba en el valle, abajo en la cresta
    this.pitch += (pitchT - this.pitch) * Math.min(1, dt * 3);
    this.yawVis += ((this.psi - this.phi) * C.driftYaw - this.yawVis) * Math.min(1, dt * 6);
    this.spin = Math.max(0, this.spin - dt * 0.9);

    if (this.deckScrape > 0.03) { this.v *= 1 - Math.min(0.12, this.deckScrape * 0.3) * dt; this.scrapeT += dt; }
    else this.scrapeT = Math.max(0, this.scrapeT - dt * 2);
    this.updateEngine(dt, locked ? 0.25 + input.throttle * 0.5 : 0.2 + this.throttle * 0.8 + (boostOn ? 0.5 : 0), boostOn);
    this.updateTransform();
  }

  updateEngine(dt, power, boostOn = false) {
    const u = this.exhaustMat.uniforms;
    this.power = power;
    // La llama sigue a la potencia con inercia. Los rivales alternan acelerador (1 / 0,35 / 0) y con él el boost, a veces en
    // fotogramas seguidos: la potencia saltaba de 1,1 a 0,4 y vuelta, y las llamas que el jugador lleva delante (rivales
    // a los que sigue sin boost) se alargaban y encogían como cilindros que parpadean.
    if (this.powerVis === undefined || dt <= 0) this.powerVis = power;
    else this.powerVis += (power - this.powerVis) * Math.min(1, dt * (power > this.powerVis ? 7 : 5));
    power = this.powerVis;
    u.uPower.value = power;
    u.uTime.value = this.t;
    u.uBoost.value += ((boostOn ? 1 : 0) - u.uBoost.value) * Math.min(1, dt * (boostOn ? 6 : 3));
    const p2 = this.plumeMat.uniforms;
    p2.uPower.value = power; p2.uTime.value = this.t; p2.uBoost.value = u.uBoost.value;
    if (this.sailMat) { const p3 = this.sailMat.uniforms; p3.uPower.value = power; p3.uTime.value = this.t; p3.uBoost.value = u.uBoost.value; }
    if (this.sailMat) { u.uPower.value *= 0.4; p2.uPower.value *= 0.4; }   // cuatro toberas grandes: llamas más contenidas para que se lea la vela
    const len = (0.5 + power * 1.3 + u.uBoost.value) * (this.def.ventral ? 0.55 : 1);   // ventrales: llama corta, no atraviesa el tablero
    // vibración suave (antes aleatoria en cada fotograma: a 30 fps en el móvil se veía como un parpadeo)
    const flick = 0.97 + 0.03 * Math.sin(this.t * 13.0 + (this.seedFl ??= Math.random() * 6.28)) * Math.sin(this.t * 7.3);
    for (const e of this.exhausts) { const r = e.userData.r * (0.85 + power * 0.25); e.scale.set(r, r, len); }
    for (const e of this.plumes) { const r = e.userData.r * (1.35 + power * 0.45 + u.uBoost.value * 0.3); e.scale.set(r, r, len * (1.35 + u.uBoost.value * 0.45) * flick); }
    for (const e of this.sails || []) {                                   // vela: ancha en x local, fina en y, más larga que el penacho
      const r = e.userData.r, w = r * (2.6 + power * 2.2 + u.uBoost.value * 2.0);
      e.scale.set(w, w * 0.16, len * (1.8 + u.uBoost.value * 0.9) * flick);
    }
    for (const h of this.halos) { const r = h.userData.r * (1.7 + power * 1.5 + u.uBoost.value * 1.2) * flick; h.scale.set(r, r, 1); }
    this.haloMat.opacity = Math.min(0.7, 0.2 + power * 0.4);
    for (const m of this.reactorMats) m.emissiveIntensity = 1.6 + power * 2.6;
    if (this.engineLight) {
      const dark = !!CONFIG.headlight, on = !this.out;
      this.syncLights();
      this.engineLight.intensity = on ? (0.8 + power * 4) * (dark ? 4 : 1) : 0; this.engineLight.distance = dark ? 34 : 14;
      if (this.headLight) this.headLight.intensity = on ? 90 : 0;   // foco frontal (VIRGIL-CTHULHU ABYSS): en las minas la luz de la nave deja ver el trazado
    }
  }

  updateTransform() {
    const F = this.track.sample(this.s, this.frame);
    if (this.track.flight && this.track.flightAt(this.s) > 0) {           // vuelo libre: marco girado sobre el arco
      const P = this.track.place(this.s, this.x, 0, F, _pl);
      F.right.copy(_pl.right); F.up.copy(_pl.up); this._flyPos = P.pos;
    } else this._flyPos = null;
    const c = Math.cos(this.psi), sn = Math.sin(this.psi);
    this.fwd.copy(F.tan).multiplyScalar(c).addScaledVector(F.right, -sn).normalize();
    this.upv.copy(F.up);
    const left = _v.crossVectors(this.upv, this.fwd).normalize();
    _m.makeBasis(left, this.upv, this.fwd);
    this.root.quaternion.setFromRotationMatrix(_m);
    if (this._flyPos) this.root.position.copy(this._flyPos).addScaledVector(F.up, this.h - this.bottom);
    else this.root.position.copy(F.pos).addScaledVector(F.right, this.x).addScaledVector(F.up, this.h - this.bottom + this.track.jumpLift(this.s, this.v));
    const sp = this.spin > 0 ? (1 - this.spin) : 0;
    const spinYaw = this.spin > 0 ? Math.PI * 2 * (1 - Math.pow(1 - sp, 2)) : 0;
    _e.set(this.pitch + Math.sin(sp * 20) * this.spin * 0.25, this.yawVis + spinYaw, this.roll + Math.sin(sp * 14) * this.spin * 0.6, 'YXZ');
    this.body.quaternion.setFromEuler(_e);
    this.body.position.y = this.susp || 0;
    // holgura: el punto más bajo del casco (ya inclinado) nunca baja del tablero; si lo intenta, roza
    if (this.lowPts) {
      const me = _m.makeRotationFromQuaternion(this.body.quaternion).elements, sc = CONFIG.shipScale || 1;
      let low = Infinity, lp = null;
      for (const p of this.lowPts) { const y = (me[1] * p.x + me[5] * p.y + me[9] * p.z) * sc; if (y < low) { low = y; lp = p; } }
      const base = this.h - this.bottom + (this.out ? 0 : this.track.jumpLift(this.s, this.v)) + this.body.position.y;
      const extra = Math.max(0, (this.out ? 0.02 : 0.1) - (base + low));
      this.deckScrape = this.out ? 0 : extra; this.scrapePt = lp;
      if (extra > 0) this.root.position.addScaledVector(F.up, extra);
    }
    const cp = Math.cos(this.phi), sphi = Math.sin(this.phi);
    this.velocity.copy(F.tan).multiplyScalar(cp).addScaledVector(F.right, -sphi).multiplyScalar(this.v);
  }

  // Caída fuera del tablero en un salto: sigue la inercia, cae y da vueltas; reaparece antes del labio
  startFall() {
    const tr = this.track;
    let g = null; for (const q of tr.gaps) if (tr.delta(q.s1, this.s) >= -2 && tr.delta(q.s1, this.s) < 60) g = q;
    this.fallGap = g || { s0: this.s - 200 };
    this.fall = 1e-4; this.fallY = 0; this.fallVy = 2; this.fallVx = -this.v * Math.sin(this.phi);
    this.fallRoll = (this.x > 0 ? 1 : -1) * (1.2 + Math.random()); this.invuln = 4;
    this.boosting = false; this.boostKick = 0; this.mega = 0; this.fallEvent = 'fell';
    this.fallLethal = !!this.branch?.lethal;              // desde un ramal sobre la lava: no hay vuelta
  }

  // Ramales (ÍO): al cruzar sA del lado del desvío la nave pasa a la geometría del ramal; en sB vuelve a la principal.
  // x se traduce con el desplazamiento del eje en cada extremo; s sigue midiendo la ruta principal.
  routeStep() {
    const ps = this._ps; this._ps = this.s;
    const b = this.branch;
    if (b) {
      if (b.main.delta(b.sB, this.s) >= 0) { this.x += b.offB; this.track = b.main; this.branch = null; this.routeEvent = 'merge'; }
      return;
    }
    const main = this.track;
    if (!main.branches?.length || ps === undefined) return;
    for (const q of main.branches) {
      const d0 = main.delta(q.sA, ps), d1 = main.delta(q.sA, this.s);
      if (d0 < 0 && d1 >= 0 && d1 < 40 && q.side * (this.x - q.splitX) > 0) {
        this.branch = q; this.track = q.view; this.x -= q.offA; this._ps = this.s; this.routeEvent = q.id;
        return;
      }
    }
  }
  // vuelve a la ruta principal (salida, reinicio, caída no letal)
  leaveBranch() { if (this.branch) this.track = this.branch.main; this.branch = null; }   // null siempre (no undefined): cohetes y esferas comparan rutas
  fallUpdate(dt) {
    this.fall += dt;
    this.v *= Math.exp(-0.25 * dt);
    this.s = this.track.wrap(this.s + this.v * Math.cos(this.phi) * dt);
    this.x += this.fallVx * dt;
    this.fallVy += (this.fallLethal ? 24 : 15) * dt; this.fallY += this.fallVy * dt;
    this.power = 0.15; this.updateEngine(dt, 0.15);
    this.updateTransform();
    this.root.position.y -= this.fallY;
    // cayendo junto a un asteroide (CERES): contra la roca se estrella, no la atraviesa
    { const rt = this.track.b?.main || this.track; if (rt.rockAt && rt.rockAt(this.root.position)) { this.fall = 0; this.crashRock(); return; } }
    const k = this.fall;
    _e.set(0.35 * k, this.yawVis + 0.6 * k, this.fallRoll * k, 'YXZ'); this.body.quaternion.setFromEuler(_e);
    this.deckScrape = 0;
    // desde un desvío letal la nave cae de verdad hasta la lava o la roca (antes desaparecía a los 2,6 s, aún en el aire)
    const gnd = this.fallLethal && this.track.b?.main.groundAt;
    const landed = gnd ? this.root.position.y <= gnd(this.root.position.x, this.root.position.z) + 1.5 || this.fall > 9 : this.fall > 2.6;
    if (landed && this.fallLethal) {                    // en la lava: eliminada, sin restos
      this.fall = 0; this.fallLethal = false;
      this.hull = 0; this.out = true; this.sunk = true; this.dead = 1e9; this.outAt = this.t;
      this.boost = 0; this.ammo = 0; this.heavy = 0; this.v = 0; this.draft = 0;
      this.root.visible = false; this.fallEvent = 'lava';
      return;
    }
    if (this.fall > 2.6 && !this.fallLethal) {
      this.leaveBranch();
      const R = CONFIG.respawn;
      this.s = this.track.wrap(this.fallGap.s0 - 110);
      this.x = 0; this.psi = 0; this.phi = 0; this.omega = 0; this.v = 60; this.fall = 0; this.inGap = false; this.airLoose = 0;
      this.h = this.C.hover; this.hv = 0; this.spin = 0; this.stun = 0; this.invuln = R.invuln;
      if (this.race) this.race.prevS = this.s;
      this.respawned = true; this.fallEvent = 'back';
      this.updateTransform();
    }
  }

  // Contra la roca de un asteroide en un salto (CERES): eliminada en el acto; main.js pone la explosión (fallEvent 'rock')
  crashRock() {
    if (this.out) return;
    this.inGap = false; this.fallLethal = false; this.leaveBranch();
    this.hull = 0; this.out = true; this.sunk = true; this.dead = 1e9; this.outAt = this.t;
    this.boost = 0; this.ammo = 0; this.heavy = 0; this.boosting = false; this.boostKick = 0; this.mega = 0; this.draft = 0;
    this.crashPos = this.root.position.clone(); this.v = 0;
    this.root.visible = false; this.fallEvent = 'rock';
  }

  // Impacto de cohete: frenazo, trompo y un instante sin control. Devuelve 'hit' | 'destroyed' | null
  // n: puntos de blindaje que quita (2 = las dos cargas del cohete púrpura en la misma nave)
  hit(n = 1) {
    if (this.out || this.invuln > 0) return null;
    this.hull -= n;
    if (this.hull <= 0) {                                 // eliminada: sin reconstrucción
      this.hull = 0; this.out = true; this.dead = 1e9; this.outAt = this.t;
      this.boost = 0; this.ammo = 0; this.heavy = 0; this.boosting = false; this.boostKick = 0; this.mega = 0; this.draft = 0;
      this.v *= 0.55; this.spin = 1; this.hv += 4 / this.C.mass;
      this.wreckRoll = (Math.random() < 0.5 ? -1 : 1) * (0.32 + Math.random() * 0.2);
      this.setDamage();
      return 'destroyed';
    }
    this.setDamage();
    this.v *= (this.C.hitKeep ?? 0.38) * (n > 1 ? 0.8 : 1);
    this.spin = 1; this.stun = (this.C.hitStun ?? 0.7) * (n > 1 ? 1.4 : 1);
    this.hv += 3.5 / this.C.mass;
    this.boostKick = 0; this.boosting = false; this.mega = 0;
    return 'hit';
  }

  // 0 = intacta … 1 = último impacto antes de quedar fuera
  setDamage() {
    this.dmg = this.out ? 1 : (this.maxHull - this.hull) / Math.max(1, this.maxHull - 1);
    const k = this.out ? 0.22 : 1 - 0.28 * this.dmg;
    for (const d of this.dmgMats) { d.m.color.copy(d.c).multiplyScalar(k); if (d.m.roughness !== undefined) d.m.roughness = Math.min(1, d.r + 0.35 * this.dmg); }
    const on = !this.out;
    this.applyFx();
    for (const m of this.reactorMats) m.emissiveIntensity = on ? 1.6 : 0.05;
  }

  wreckUpdate(dt) {
    const tr = this.track;
    tr.sample(this.s, this.frame);
    this.v = Math.max(0, this.v * Math.exp(-1.4 * dt) - 9 * dt);
    const ds = this.v * Math.cos(this.phi) * dt;
    this.s = tr.wrap(this.s + ds);
    this.x += -this.v * Math.sin(this.phi) * dt;
    const lim = this.C.wallAt * tr.wAt(this.s) - this.halfWidthGeo * 0.85;
    if (Math.abs(this.x) > lim) { this.x = Math.sign(this.x) * lim; this.phi *= -0.3; this.v *= 0.7; }
    const rest = 0.05;                                   // tendida sobre el tablero
    this.h += (rest - this.h) * Math.min(1, dt * 2.5); this.hv = 0;
    this.susp *= Math.exp(-3 * dt); this.suspV = 0;
    this.roll += (this.wreckRoll - this.roll) * Math.min(1, dt * 2);
    this.pitch += (0.1 - this.pitch) * Math.min(1, dt * 2);
    this.spin = Math.max(0, this.spin - dt * 0.6);
    this.power = 0; this.throttle = 0;
    this.updateTransform();
  }

  respawn() {
    this.leaveBranch();
    const R = CONFIG.respawn;
    this.s = this.track.wrap(this.s - R.back);
    this.x = 0; this.psi = 0; this.phi = 0; this.omega = 0; this.v = 45;
    this.hull = this.maxHull; this.invuln = R.invuln; this.dead = 0;
    this.root.visible = true; this.spin = 0; this.stun = 0; this.h = this.C.hover;
    if (this.race) this.race.prevS = this.s;             // no cuenta como cruce de meta
    this.respawned = true;
  }

  // Esfera verde: carga de boost + empujón inmediato
  boostPad() {
    this.boost = Math.min(1, this.boost + 0.45);
    this.boostKick = Math.max(this.boostKick, 0.9 * (this.C.kick || 1));
  }

  // Esfera azul: mega turbo. Llena la energía de boost y lanza la nave unos segundos
  megaPad() {
    this.boost = 1;
    this.mega = CONFIG.mega.time;
    this.boostKick = Math.max(this.boostKick, CONFIG.mega.time);
  }

  // Esfera dorada (HELIX): turbo doble. Más largo y con el doble de empuje y de punta que el mega
  doublePad() {
    this.boost = 1;
    this.mega = CONFIG.mega.time * 1.3; this.megaX = 2;
    this.boostKick = Math.max(this.boostKick, this.mega);
  }

  worldPoint(local, out) { return out.copy(local).applyMatrix4(this.model.matrixWorld); }

  get kmh() { return this.v * 3.6; }
}
