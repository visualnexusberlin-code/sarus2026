// NAVE INSIGNIA SARUS (dic. 2026): modelo de Dear (Meshy), nave colosal de escenario, no jugable.
// Rótulo SARUS, rayo, ventanas y toberas van en la textura (tools/insignia/livery.py); aquí se carga aparte del resto
// de modelos, se fondea junto a la estación y se le añaden balizas y lanzaderas, que son las que dan la escala.
// Proa hacia +X, 1,9 unidades de eslora en el archivo. Dónde va en cada circuito: tabla SITIOS.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { QUALITY } from './quality.js';
import { Promocion } from './insignia_luces.js';

const URL_GLB = QUALITY.lite ? 'insignia_lite.glb' : 'insignia.glb', ESLORA = 1.9;
let pending = null;
// una sola descarga para toda la sesión; si falla (visor sin archivos aparte), el circuito sigue sin la nave
export function loadInsignia() {
  pending ??= new GLTFLoader().loadAsync(URL_GLB).then((g) => { let m = null; g.scene.traverse((o) => { if (o.isMesh) m = o; }); return m; })
    .catch((e) => { console.info('[SRS] nave insignia no disponible:', e?.message || e); pending = null; return null; });
  return pending;
}

// Dónde se fondea en cada estación, medido desde un punto `s` de la pista: `dist` m hacia delante, `lat` m a la derecha y
// `h` m por encima. El rumbo sale solo: el costado queda entre la mirada y el sol, para que el rótulo se lea iluminado
// (relleno: luz reflejada donde el sol queda detrás; giro: retoque en grados; popa: true si se ve alejándose). Sin entrada en la tabla, no hay nave (Mercurio y Venus, a propósito).
const SITIOS = {
  itaka: { s: 0, dist: 3400, lat: -2450, h: 1300, puerto: [168, -200, 59] },
  ceres: { s: 0, dist: 3600, lat: -390, h: 960, luz: 1.8, relleno: [1.3, 0.87, 0.5], puerto: [-300, -40, 300] },
  cassini: { s: 0, dist: 3200, lat: -2200, h: 900, puerto: [0, 0, 0] },
  miranda: { s: 0, dist: 3400, lat: 0, h: 1300, puerto: [600, 60, 600] },
  triton: { s: 0, dist: 2900, lat: -1500, h: 1150, puerto: [0, 40, 0] },
  pluto: { s: 0, dist: 3200, lat: 0, h: 1300, puerto: [0, 40, 0] },
  helix: { s: 4100, dist: 3500, lat: 0, h: 1150, luz: 3, relleno: [3.2, 2.5, 1.9], puerto: [-1300, 500, -2000] },
};
export function fondear(def, world, own, track) {
  const c = SITIOS[def.id]; if (!c || new URLSearchParams(location.search).has('noinsignia')) return null;
  const { pos, q } = sitio(c, def, track);
  const I = new Insignia(world, own, { pos, q, eslora: c.eslora, luz: c.luz, relleno: c.relleno, puerto: c.puerto && new THREE.Vector3(...c.puerto) });
  I.probar = (o) => sitio({ ...c, ...o }, def, track);   // para buscar encuadres desde la consola: __srs.insignia.probar({ lat, h })
  return I;
}
// Posición y rumbo de un sitio de la tabla
export function sitio(c, def, track) {
  const F = track.frame(); track.sample(c.s, F);
  // vertical del sitio: la del mundo, o hacia el eje de giro en un hábitat rotatorio (HELIÓPOLIS). B lleva Y a esa vertical
  const U = track.gravUp ? track.gravUp(F.pos, new THREE.Vector3()) : new THREE.Vector3(0, 1, 0), B = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), U), Bi = B.clone().invert();
  const plano = (v) => v.clone().applyQuaternion(Bi).setY(0).normalize();
  const t = plano(F.tan), d = t.clone().multiplyScalar(c.dist).add(new THREE.Vector3(-t.z, 0, t.x).multiplyScalar(c.lat)).setY(c.h);
  const pos = F.pos.clone().add(d.clone().applyQuaternion(B)), mira = d.clone().setY(0).normalize().negate();
  const n = mira.clone().multiplyScalar(1.25).add(plano(def.atmosphere.sunDir)).normalize();     // normal del costado visible
  let a = Math.atan2(n.z, n.x) + Math.PI / 2; const proa = Math.cos(a) * mira.x + Math.sin(a) * mira.z;
  if ((proa < 0) !== !!c.popa) a += Math.PI;                             // proa hacia la pista
  const q = B.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a - (c.giro || 0) * Math.PI / 180));
  return { pos, q };
}

export function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,255,255,0.7)'); q.addColorStop(0.45, 'rgba(255,255,255,0.14)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

// posiciones en unidades del modelo
const ROJAS = [[-0.087, 0.442, 0.04], [0.056, 0.428, 0], [-0.168, -0.444, 0], [0.71, 0.276, 0], [0.768, 0.288, 0]];   // puntas de las antenas
const BLANCAS = [[0.944, 0.07, 0], [0.905, -0.318, 0], [-0.62, 0.02, 0.17], [-0.62, 0.02, -0.17]];                     // proa y costados
const TOBERAS = [[-0.96, 0.082, 0, 0.2], [-0.96, -0.125, 0, 0.16], [-0.68, -0.045, 0.125, 0.13], [-0.68, -0.045, -0.125, 0.13]];

class Insignia {
  // pos: centro (m) · q: orientación (proa +X) · eslora (m) · luz: refuerzo donde queda a contraluz · puerto: de dónde van y vienen las lanzaderas
  constructor(world, own, { pos, q, eslora = 2200, luz = 1, relleno = null, puerto = null }) {
    this.t = 0; this.base = pos.clone(); this.k = eslora / ESLORA;
    const g = this.group = new THREE.Group(); g.name = 'NAVE INSIGNIA'; g.position.copy(pos); g.quaternion.copy(q); this.q0 = q.clone();
    this.trafico = new THREE.Group(); world.add(g, this.trafico);        // vacíos hasta que llega el casco: nunca balizas sueltas en el cielo
    loadInsignia().then((src) => { if (src && world.parent) this.montar(src, own, luz, puerto, relleno); });
  }

  montar(src, own, luz, puerto, relleno) {
    const g = this.group, k = this.k, esc = k * ESLORA / 2200, cuerpo = new THREE.Group(); cuerpo.scale.setScalar(k);
    const m = src.material.clone(); m.envMapIntensity = luz; m.emissiveIntensity = 1.5 * Math.sqrt(luz); m.userData.track = true;   // track: la cámara de la intro no la toma por terreno
    // relleno: luz reflejada por la estación sobre el costado visible, donde el sol queda detrás ([r, g, b], se suma al color del casco)
    this.uRelleno = { value: new THREE.Vector3(...(relleno || [0, 0, 0])) };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRelleno = this.uRelleno;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRelleno;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 lr = normalize(normalize(vViewPosition) + (viewMatrix * vec4(0.0, 0.45, 0.0, 0.0)).xyz + vec3(0.35, 0.0, 0.0)); float wr = max(dot(normal, lr), 0.0);
            totalEmissiveRadiance += diffuseColor.rgb * uRelleno * wr * wr; }`);
    };
    m.customProgramCacheKey = () => 'insigniaRelleno';
    for (const n of ['map', 'emissiveMap', 'normalMap']) if (m[n]) m[n].anisotropy = QUALITY.lite ? 2 : 8;
    const o = this.casco = new THREE.Mesh(src.geometry, m); o.position.copy(src.position); o.quaternion.copy(src.quaternion); o.scale.copy(src.scale);   // la cuantización guarda aquí su escala
    o.name = 'NAVE INSIGNIA | casco'; o.userData.noChunk = true; cuerpo.add(o); own.push(m);
    const tex = glowTex(); own.push(tex);
    const puntos = (list, color, size) => {
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
      const pm = new THREE.PointsMaterial({ map: tex, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const p = new THREE.Points(q, pm); p.frustumCulled = false; own.push(q, pm); return p;
    };
    this.rojas = puntos(ROJAS, 0xff3018, 78 * esc); this.blancas = puntos(BLANCAS, 0xe8f2ff, 95 * esc); cuerpo.add(this.rojas, this.blancas);
    for (const [x, y, z, s] of TOBERAS) {
      const sm = new THREE.SpriteMaterial({ map: tex, color: 0x4aa0ff, opacity: 0.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const sp = new THREE.Sprite(sm); sp.position.set(x - 0.03, y, z); sp.scale.setScalar(s * 1.7); cuerpo.add(sp); own.push(sm);
    }
    // lanzaderas: puntos de luz que van y vienen entre la nave y el puerto
    if (puerto) {
      const n = QUALITY.lite ? 8 : 16, pos = this.base; this.rutas = [];
      for (let i = 0; i < n; i++) {
        const r = (j) => { const s = Math.sin(i * 91.7 + j * 47.3) * 43758.5453; return s - Math.floor(s); };
        const ini = new THREE.Vector3((r(1) - 0.4) * 0.9, -0.1 + r(2) * 0.2, 0).multiplyScalar(k).applyQuaternion(g.quaternion).add(pos);
        const fin = puerto.clone().add(new THREE.Vector3((r(4) - 0.5) * 700, (r(5) - 0.5) * 260, (r(6) - 0.5) * 700));
        const med = ini.clone().lerp(fin, 0.5).add(new THREE.Vector3((r(7) - 0.5) * 900, 160 + r(8) * 420, (r(9) - 0.5) * 900));
        this.rutas.push({ c: new THREE.QuadraticBezierCurve3(ini, med, fin), f: r(10), v: (70 + 60 * r(11)) / ini.distanceTo(fin), dir: i % 2 ? 1 : -1 });
      }
      this.lanz = puntos(this.rutas.map(() => [0, 0, 0]), 0xffd9a0, 26); this.trafico.add(this.lanz);
    }
    if (!QUALITY.lite && !new URLSearchParams(location.search).has('nopromo')) { this.promo = new Promocion(cuerpo, own, tex, esc); }   // espiga de luces, haces y pantalla (insignia_luces.js)
    g.add(cuerpo);
  }

  update(dt) {
    if (!this.casco) return;
    const t = this.t += dt;
    this.group.position.y = this.base.y + Math.sin(t * 0.11) * 9;     // fondeada: solo respira
    this.group.quaternion.copy(this.q0).multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), Math.sin(t * 0.07) * 0.006));
    const p = t % 2.4; this.rojas.material.opacity = 0.25 + 0.75 * Math.exp(-(((p - 0.5) / 0.28) ** 2));
    const q = t % 3.1; this.blancas.material.opacity = q < 0.09 || (q > 0.24 && q < 0.33) ? 1 : 0.06;   // doble destello
    this.promo?.update(t);
    if (this.lanz) {
      const a = this.lanz.geometry.attributes.position, v = _v;
      this.rutas.forEach((r, i) => { const u = (r.f + t * r.v) % 1; r.c.getPoint(r.dir > 0 ? u : 1 - u, v); a.setXYZ(i, v.x, v.y, v.z); });
      a.needsUpdate = true;
    }
  }
}
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
