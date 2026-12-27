// CABECERA «IGNICIÓN» (Dear, 27 dic. 2026). La carga es la apertura:
//   1 reactor: el Sol, cubierto de placas que se abren con el progreso real de la carga
//   2 viaje: la cámara retrocede hasta ver todo el sistema y cae hacia la Tierra (salto de velocidad)
//   3 nave insignia: se acerca hasta que su rótulo SARUS llena el cuadro y se convierte en el título (mismo sitio, mismo tamaño)
//   4 escena viva: Tierra, anillo, circuito y VEGA, con paralaje; encima, el menú de siempre
// Solo calidad completa. La ligera (móvil) y ?portada conservan la ilustración. ?intro repite la apertura; se ve entera una vez por sesión.
// Todo cuelga del renderer del juego (un solo contexto WebGL). Al salir del menú suelta sus búferes (dormir()).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { loadInsignia, glowTex } from './insignia.js';
import { Promocion } from './insignia_luces.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const cl = (x) => Math.min(1, Math.max(0, x)), sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const azar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const LV = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', LF = '#include <common>\n#include <logdepthbuf_pars_fragment>\n', LP = '#include <logdepthbuf_vertex>\n', LD = '#include <logdepthbuf_fragment>\n';
const RUIDO = `float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(mix(hh(i), hh(i+vec3(1,0,0)), f.x), mix(hh(i+vec3(0,1,0)), hh(i+vec3(1,1,0)), f.x), f.y), mix(mix(hh(i+vec3(0,0,1)), hh(i+vec3(1,0,1)), f.x), mix(hh(i+vec3(0,1,1)), hh(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fb(vec3 p){ float a = 0.0, w = 0.5; for (int i = 0; i < OCT; i++){ a += n3(p) * w; p = p * 2.03 + 1.7; w *= 0.5; } return a; }`;
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

// Tiempos (s) desde que termina la carga
const T = { retro: 1.9, caida: 5.6, nave: 6.0, casa: 11.2, titulo: 11.35, grua: 11.9, fin: 15.0, anillo: 12.6, vega: 13.7, menu: 14.4 };
// Título: sitio en pantalla y caja de las letras dentro de la imagen (1820 × 516)
const IMG = { w: 1820, h: 516, x0: 283, x1: 1527, y0: 162, y1: 352 };
// Rótulo del casco, en unidades del modelo de la nave insignia
const ROT = { x: 0.38, y: -0.077, w: 0.49, z: 0.16, giro: 0.03, alabeo: -0.06 };

export class Cabecera {
  constructor(renderer, { titulo, reducido = false } = {}) {
    this.r = renderer; this.img = titulo; this.reducido = reducido; this.t = -1; this.reloj = 0; this.p = 0; this.pv = 0; this.estado = 'carga'; this.raton = V(); this.rat = V(); this.own = [];
    this.ROT = ROT; this.uT = { value: 0 }; this.glow = glowTex(); this.camS = new THREE.PerspectiveCamera(42, 1, 0.05, 6000); this.camT = new THREE.PerspectiveCamera(42, 1, 0.1, 9000);
    this.sistema(); this.casa();
    this.alMover = (e) => this.raton.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0); addEventListener('pointermove', this.alMover, { passive: true });
    this.nave = loadInsignia().then((m) => { if (m) this.ponNave(m); }).catch(() => {});
  }
  get activa() { return this.estado !== 'viva'; }
  progreso(p) { this.p = Math.max(this.p, p); }

  // ── 1 y 2 · Sistema solar ──
  sistema() {
    const S = this.S = new THREE.Scene(); S.background = new THREE.Color(0x010205); const r = azar(77);
    // núcleo de fuego
    const nm = this.nucleo = new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uA: { value: 0 } }, vertexShader: `${LV}varying vec3 vO, vN; void main(){ vO = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n${LP}}`,
      fragmentShader: `#define OCT 4\n${LF}uniform float uT, uA; varying vec3 vO, vN; ${RUIDO}
        void main(){\n${LD} vec3 q = vO * 2.2; float a = fb(q + vec3(0.0, uT * 0.12, 0.0)), b = fb(q * 1.7 + a * 2.6 - uT * 0.07); float f = smoothstep(0.25, 0.85, b);
          vec3 c = mix(vec3(0.55, 0.05, 0.005), vec3(3.4, 1.15, 0.2), f); c = mix(c, vec3(6.0, 4.4, 2.4), smoothstep(0.62, 0.95, b)); gl_FragColor = vec4(c * (0.35 + 1.5 * uA), 1.0); }` });
    this.sol = new THREE.Mesh(new THREE.SphereGeometry(1.5, 64, 48), nm); S.add(this.sol);
    // placas hexagonales
    const ico = new THREE.IcosahedronGeometry(1, 3).attributes.position, vis = new Map(); for (let i = 0; i < ico.count; i++) { const v = V().fromBufferAttribute(ico, i).normalize(); vis.set(v.toArray().map((q) => q.toFixed(3)).join(), v); }
    const dirs = this.dirs = [...vis.values()], pg = new THREE.CylinderGeometry(0.262, 0.285, 0.12, 6, 1); pg.rotateX(Math.PI / 2);
    const pm = new THREE.MeshStandardMaterial({ color: 0x1b222c, metalness: 0.9, roughness: 0.38 });
    pm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.2); totalEmissiveRadiance += vec3(0.16, 0.5, 1.0) * rim * 0.75; }`); };
    this.placas = new THREE.InstancedMesh(pg, pm, dirs.length); this.placas.frustumCulled = false; S.add(this.placas); this.fase = dirs.map(() => r()); this.alza = dirs.map(() => 0);
    const fuego = new THREE.PointLight(0xff7a2a, 30, 30, 1.6); S.add(fuego); this.fuego = fuego;
    const frio = new THREE.DirectionalLight(0x5aa0ff, 1.4); frio.position.set(-4, 5, 3); S.add(frio); const cal = new THREE.DirectionalLight(0xffb070, 0.5); cal.position.set(5, -3, 2); S.add(cal);
    const halo = (c, s, o) => { const m = new THREE.SpriteMaterial({ map: this.glow, color: c, opacity: o, ...ADD }), h = new THREE.Sprite(m); h.scale.setScalar(s); S.add(h); return h; };
    this.halo = [halo(0xff8a3a, 9, 0.5), halo(0x3a78ff, 14, 0.16)];
    // órbitas y planetas: [radio, ángulo final, tamaño, colores, bandas]
    this.uOrb = { value: 0 };
    const P = [[5, 2.3, 0.3, 0x8a7d70, 0x4a443f, 2], [7.4, 4.1, 0.55, 0xe8c88a, 0xb98a4a, 3], [10.6, 1.5708, 0.62, 0x1f5fd0, 0x86b4e0, 2], [14.5, 1.33, 0.5, 0xc8683a, 0x7a3a22, 2], [24, 1.72, 2.3, 0xd8b48a, 0x9a6a44, 9], [35, 1.4, 1.9, 0xe0c890, 0xb09a68, 12], [47, 2.6, 1.2, 0x9ad8e0, 0x7ac0d0, 2], [59, 0.6, 1.2, 0x3a5ae0, 0x2a3aa0, 3], [70, 3.6, 0.45, 0xc8b0a0, 0x70584a, 2]];
    const orb = [], oa = [], or = [];
    this.planetas = P.map(([R, a, s, c1, c2, b], k) => {
      const N = 220; for (let i = 0; i < N; i++) for (const j of [i, i + 1]) { const q = a - (1 - j / N) * TAU; orb.push(Math.cos(q) * R, 0, Math.sin(q) * R); oa.push(j / N); or.push(k); }
      const m = new THREE.ShaderMaterial({ uniforms: { c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, b: { value: b } }, vertexShader: `${LV}varying vec3 vO, vN, vW; void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n${LP}}`,
        fragmentShader: `#define OCT 4\n${LF}uniform vec3 c1, c2; uniform float b; varying vec3 vO, vN, vW; ${RUIDO}
          void main(){\n${LD} vec3 o = normalize(vO), N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(-vW); float n = fb(o * 3.0), g = b > 5.0 ? 0.5 + 0.5 * sin(o.y * b * 3.0 + n * 3.0) : smoothstep(0.42, 0.6, fb(o * b + n));
            vec3 c = mix(c1, c2, g) * (0.7 + 0.6 * n); float d = max(dot(N, L), 0.0), rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0); gl_FragColor = vec4(c * (0.17 + 1.7 * d) + c1 * rim * (0.12 + 0.9 * smoothstep(-0.3, 0.5, dot(N, L))), 1.0); }` });
      const me = new THREE.Mesh(new THREE.SphereGeometry(s, 48, 32), m); me.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); me.scale.setScalar(0.001); S.add(me);
      if (k === 5) { const an = new THREE.Mesh(new THREE.RingGeometry(2.4, 4.3, 96, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: `${LV}varying vec3 vO; void main(){ vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n${LP}}`, fragmentShader: `${LF}varying vec3 vO; void main(){\n${LD} float q = (length(vO.xy) - 2.4) / 1.9; float a = 0.35 + 0.35 * sin(q * 60.0) * sin(q * 23.0 + 1.0); a *= smoothstep(0.0, 0.08, q) * (1.0 - smoothstep(0.9, 1.0, q)) * (1.0 - 0.9 * smoothstep(0.03, 0.0, abs(q - 0.62))); gl_FragColor = vec4(vec3(0.95, 0.82, 0.6) * 1.1, a); }` })); an.rotation.x = -1.2; an.rotation.y = 0.25; me.add(an); }
      return me; });
    const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(orb, 3)); og.setAttribute('aA', new THREE.Float32BufferAttribute(oa, 1)); og.setAttribute('aK', new THREE.Float32BufferAttribute(or, 1));
    S.add(new THREE.LineSegments(og, new THREE.ShaderMaterial({ ...ADD, uniforms: { uO: this.uOrb }, vertexShader: `${LV}attribute float aA, aK; uniform float uO; varying float vA; void main(){ float h = clamp(uO * 1.7 - aK * 0.075, 0.0, 1.0); vA = aA < h ? 0.16 + 0.9 * exp(-(h - aA) * 7.0) : 0.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n${LP}}`, fragmentShader: `${LF}varying float vA; void main(){\n${LD} if (vA <= 0.0) discard; gl_FragColor = vec4(vec3(0.4, 0.72, 1.0) * vA, 1.0); }` })));
    // estrellas y líneas de velocidad (caja que envuelve a la cámara)
    S.add(this.estrellas(5200, 2600, 41));
    const n = 2600, lp = [], lf = []; for (let i = 0; i < n; i++) { const p = [r(), r(), r()]; for (const f of [0, 1]) { lp.push(...p); lf.push(f); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('aF', new THREE.Float32BufferAttribute(lf, 1));
    this.uVel = { value: V() }; this.uCam = { value: V() }; this.uLin = { value: 0 };
    const li = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ ...ADD, uniforms: { uV: this.uVel, uC: this.uCam, uL: this.uLin }, vertexShader: `${LV}attribute float aF; uniform vec3 uV, uC; varying float vA; void main(){ const float B = 44.0; vec3 q = mod(position * B - uC, B) - B * 0.5; q += uC - uV * aF; float d = length(q - uC); vA = (1.0 - aF * 0.95) * smoothstep(B * 0.5, B * 0.2, d) * smoothstep(0.6, 2.5, d); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);\n${LP}}`,
      fragmentShader: `${LF}uniform float uL; varying float vA; void main(){\n${LD} gl_FragColor = vec4(mix(vec3(0.35, 0.65, 1.0), vec3(1.0, 0.8, 0.55), 0.25) * vA * uL, 1.0); }` })); li.frustumCulled = false; S.add(li);
    // recorrido: del reactor hacia fuera; luego caída entre Saturno, Júpiter y Marte hasta la Tierra
    this.r0 = V(0.6, 0.7, 7.3); this.r1 = V(-16, 50, 88);
    this.cae = new THREE.CatmullRomCurve3([this.r1, V(-4, 21, 66), V(1.5, 4.2, 42), V(2.6, 1.6, 30), V(-0.6, 0.9, 20), V(0.9, 0.35, 14), V(0.35, 0.2, 11.75)], false, 'centripetal');
  }
  estrellas(n, R, sem) {
    const r = azar(sem), p = [], c = []; for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), k = 0.25 + 0.75 * r() ** 3, t = r(); p.push(Math.cos(a) * s * R, u * R, Math.sin(a) * s * R); c.push(k * (t < 0.2 ? 1 : 0.8), k * 0.88, k * (t < 0.2 ? 0.75 : 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const e = new THREE.Points(g, new THREE.PointsMaterial({ map: this.glow, size: 3.4, sizeAttenuation: false, vertexColors: true, ...ADD })); e.frustumCulled = false; return e;
  }

  // ── 3 y 4 · La Tierra, el circuito y el anillo ──
  casa() {
    const E = this.E = new THREE.Scene(); E.background = new THREE.Color(0x010308); const C1 = this.C1 = V(0, 3.1, 15), M1 = this.M1 = V(0.2, 2.75, 0);
    // entorno para los metales: noche con una banda azul y otra ámbar
    { const e = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vO; void main(){ vO = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vO; void main(){ vec3 o = normalize(vO); float h = exp(-pow((o.y - 0.12) * 5.0, 2.0)); vec3 c = vec3(0.015, 0.025, 0.05) + vec3(0.15, 0.45, 1.3) * h * smoothstep(0.5, -0.7, o.x) + vec3(1.6, 0.75, 0.25) * h * smoothstep(0.2, 0.95, o.x) + vec3(1.5) * smoothstep(0.86, 0.95, o.y) + vec3(0.7, 0.85, 1.1) * smoothstep(0.93, 0.99, dot(o, normalize(vec3(-0.3, 0.55, 0.8)))) * 3.0; gl_FragColor = vec4(c, 1.0); }` });
      e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m)); const g = new THREE.PMREMGenerator(this.r); this.envRT = g.fromScene(e, 0.02); g.dispose(); m.dispose(); E.environment = this.envRT.texture; }
    E.add(this.estrellas(4200, 7000, 13));
    const solDir = V(0.62, 0.17, -0.77).normalize(), sun = new THREE.DirectionalLight(0xffd2a0, 3.2); sun.position.copy(solDir).multiplyScalar(100); E.add(sun);
    const key = new THREE.DirectionalLight(0xbfd8ff, 1.35); key.position.set(-30, 50, 70); E.add(key);
    // Tierra: continentes y nubes horneados una vez en una textura; luego es una esfera barata
    const rt = this.tierraRT = new THREE.WebGLRenderTarget(3072, 1536, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping }); rt.texture.anisotropy = 8;
    { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `#define OCT 8\nvarying vec2 vU; ${RUIDO} void main(){ float a = vU.x * 6.28318, b = (vU.y - 0.5) * 3.14159; vec3 o = vec3(cos(b) * cos(a), sin(b), cos(b) * sin(a));
          float land = smoothstep(0.5, 0.53, fb(o * 2.3 + 4.0)); vec3 w = vec3(fb(o * 3.0), fb(o * 3.0 + 7.0), fb(o * 3.0 + 13.0)) - 0.5; float cl = fb(o * vec3(4.0, 7.0, 4.0) + w * 3.4), fi = fb(o * 22.0 + w * 5.0);
          float nub = smoothstep(0.47, 0.72, cl * 0.78 + fi * 0.27) ; float terr = fb(o * 14.0); gl_FragColor = vec4(land, nub, terr, 1.0); }` }));
      const s = new THREE.Scene(); s.add(q); const prev = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.r.render(s, new THREE.Camera()); this.r.setRenderTarget(prev); q.geometry.dispose(); q.material.dispose(); }
    const D = 1500, c = C1.clone().add(V(Math.sin(1.135) * 0.27, -Math.sin(1.135) * 0.963, -Math.cos(1.135)).multiplyScalar(D)), RT = D * 0.9, luzT = solDir.clone().multiplyScalar(0.9).add(V(-0.1, 0.75, 0.25)).normalize();
    this.tierra = new THREE.Mesh(new THREE.SphereGeometry(RT, 256, 160), new THREE.ShaderMaterial({ uniforms: { uM: { value: rt.texture }, uS: { value: luzT }, uT: this.uT }, vertexShader: `${LV}varying vec2 vU; varying vec3 vN, vW; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n${LP}}`,
      fragmentShader: `${LF}uniform sampler2D uM; uniform vec3 uS; uniform float uT; varying vec2 vU; varying vec3 vN, vW;
        void main(){\n${LD} vec3 N = normalize(vN), V = normalize(cameraPosition - vW); vec4 m = texture2D(uM, vU); float cl = texture2D(uM, vU + vec2(uT * 0.00016, 0.0)).g, so = texture2D(uM, vU + vec2(uT * 0.00016 - 0.0022, 0.0016)).g;
          float d = dot(N, uS), dia = smoothstep(-0.05, 0.5, d), mu = clamp(dot(N, V), 0.0, 1.0); vec3 mar = mix(vec3(0.004, 0.02, 0.07), vec3(0.01, 0.07, 0.18), m.b), tie = mix(vec3(0.05, 0.085, 0.035), vec3(0.2, 0.15, 0.08), smoothstep(0.35, 0.65, m.b));
          vec3 c = mix(mar, tie, m.r) * (1.0 - 0.55 * so); vec3 H = normalize(V + uS); c += (1.0 - m.r) * vec3(1.0, 0.75, 0.5) * pow(max(dot(N, H), 0.0), 60.0) * 0.5; c = mix(c, vec3(0.78, 0.84, 0.92) * (0.62 + 0.5 * (cl - so)), cl * 0.92); c *= 0.012 + 1.15 * dia;
          float rim = pow(1.0 - mu, 4.0), v = 1.0 - mu; c = mix(c, vec3(0.07, 0.26, 0.75) * (0.05 + dia), smoothstep(0.35, 1.0, v) * 0.75); c += vec3(0.2, 0.55, 1.5) * rim * (0.12 + 1.3 * dia);
          float ciu = step(0.83, m.b * 1.25) * m.r * (1.0 - cl) * (1.0 - dia); c += vec3(1.0, 0.65, 0.3) * ciu * 0.25; gl_FragColor = vec4(c, 1.0); }` }));
    this.tierra.position.copy(c); this.tierra.rotation.set(0.5, 2.2, 0.35); E.add(this.tierra);
    const at = new THREE.Mesh(new THREE.SphereGeometry(RT * 1.018, 256, 128), new THREE.ShaderMaterial({ ...ADD, side: THREE.BackSide, uniforms: { uS: { value: luzT }, uC: { value: c }, uR: { value: RT } }, vertexShader: `${LV}varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n${LP}}`,
      fragmentShader: `${LF}uniform vec3 uS, uC; uniform float uR; varying vec3 vW; void main(){\n${LD} vec3 rd = normalize(vW - cameraPosition), oc = uC - cameraPosition; float t = dot(oc, rd); if (t < 0.0) discard; float h = length(oc - rd * t) / uR - 1.0; vec3 N = normalize(cameraPosition + rd * t - uC); float a = exp(-max(h, 0.0) * 330.0) * smoothstep(0.018, 0.012, h); float d = smoothstep(-0.35, 0.6, dot(N, uS)); gl_FragColor = vec4((vec3(0.1, 0.4, 1.3) + vec3(0.5, 0.6, 0.6) * exp(-max(h, 0.0) * 1100.0)) * a * d * 1.5, 1.0); }` })); at.position.copy(c); E.add(at);
    // el Sol, sobre el limbo
    const sp = (col, s, o, p) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: col, opacity: o, ...ADD })); m.position.copy(p); m.scale.set(s[0], s[1], 1); E.add(m); return m; }, ps = C1.clone().addScaledVector(V(0.62, 0.1, -0.78).normalize(), 1900);
    sp(0xffe2b8, [330, 330], 1, ps); sp(0xff9a4a, [1100, 1100], 0.4, ps); sp(0xffc88a, [2600, 26], 0.5, ps); sp(0xffffff, [120, 120], 1, ps);
    // circuito: eje local +X = sentido de la marcha
    const G = this.pista = new THREE.Group(), giro = -0.4; G.rotation.y = this.giroPista = giro; E.add(G); this.uEnc = { value: 0 }; this.uVx = { value: -70 };
    const rf = this.reflejo = new Reflector(new THREE.PlaneGeometry(260, 46), { textureWidth: 960, textureHeight: 540, clipBias: 0.002, multisample: 0, shader: { name: 'pista', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, uE: { value: 0 }, uX: { value: -70 } },
      vertexShader: `${LV}uniform mat4 textureMatrix; varying vec4 vR; varying vec2 vL; varying vec3 vW; void main(){ vR = textureMatrix * vec4(position, 1.0); vL = position.xy; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n${LP}}`,
      fragmentShader: `${LF}uniform sampler2D tDiffuse; uniform float uT, uE, uX; varying vec4 vR; varying vec2 vL; varying vec3 vW;
        vec3 sano(vec3 c){ return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 6.0); }
        float h(float x){ return fract(sin(x * 91.7) * 43758.5); } float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(h(i), h(i + 1.0), f); }
        float linea(float y, float w){ float a = fwidth(vL.y); return (1.0 - smoothstep(w, w + a * 1.2, abs(vL.y - y))) + 0.32 * exp(-abs(vL.y - y) * 2.6); }
        void main(){\n${LD} vec2 u = vR.xy / max(vR.w, 1e-4); float gr = n1(vL.y * 9.0) * 0.5 + n1(vL.y * 31.0) * 0.5, D = length(vW - cameraPosition); vec3 r = vec3(0.0); float s = 0.0;
          for (int i = 0; i < 9; i++) { float k = float(i) / 8.0 - 0.35; float w = exp(-k * k * 5.0); r += sano(texture2D(tDiffuse, u + vec2((gr - 0.5) * 0.004, k * 0.055 * (0.5 + gr))).rgb) * w; s += w; } r /= s;
          vec3 V = normalize(cameraPosition - vW); float fr = 0.12 + 0.88 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0); vec2 pl = vec2(vL.x / 9.0, vL.y / 5.75), pf = abs(fract(pl) - 0.5), fw = fwidth(pl); float ju = max(smoothstep(0.5 - fw.x * 1.5 - 0.004, 0.5, pf.x), smoothstep(0.5 - fw.y * 1.5 - 0.004, 0.5, pf.y));
          vec3 c = vec3(0.006, 0.009, 0.015) * (0.6 + 0.8 * gr) + r * fr * (0.55 + 0.35 * gr) * (1.0 - 0.5 * ju);
          float v = uT * 46.0, e = uE; vec3 az = vec3(0.12, 0.5, 1.6), am = vec3(1.7, 0.55, 0.08);                          // luces del tablero: corren hacia la derecha
          c += az * linea(5.2, 0.05) * (0.35 + 1.4 * pow(n1(vL.x * 0.05 - v * 0.05), 3.0)) * e; c += az * linea(-7.4, 0.07) * (0.45 + 1.6 * pow(n1(vL.x * 0.035 - v * 0.035 + 9.0), 3.0)) * e;
          c += am * linea(-3.1, 0.045) * smoothstep(0.62, 0.8, n1(vL.x * 0.07 - v * 0.05 + 40.0)) * 1.5 * e; c += am * linea(-10.6, 0.05) * smoothstep(0.55, 0.8, n1(vL.x * 0.05 - v * 0.045 + 70.0)) * 1.4 * e; c += vec3(0.8, 0.95, 1.2) * linea(0.9, 0.02) * smoothstep(0.7, 0.9, n1(vL.x * 0.12 - v * 0.09)) * e;
          float ch = fract((vL.x - abs(vL.y - 1.4) * 0.9) / 22.0); c += am * 0.5 * smoothstep(0.0, 0.01, ch) * smoothstep(0.13, 0.12, ch) * smoothstep(2.4, 2.3, abs(vL.y - 1.4)) * e;      // galones ámbar
          c += vec3(0.25, 0.65, 1.8) * exp(-pow((vL.y - 1.4) * 1.1, 2.0)) * smoothstep(uX, uX - 1.0, vL.x) * exp((vL.x - uX) * 0.055) * 0.5 * e;                      // luz de la estela
          gl_FragColor = vec4(mix(c, vec3(0.004, 0.012, 0.03), smoothstep(40.0, 130.0, D)) * smoothstep(-22.9, -21.0, vL.y + 0.0), 1.0); }` } });
    rf.rotation.x = -Math.PI / 2; G.add(rf);
    // borde lejano del tablero: muro bajo con línea de luz
    const metal = new THREE.MeshStandardMaterial({ color: 0x59636f, metalness: 0.92, roughness: 0.34 }), oscuro = new THREE.MeshStandardMaterial({ color: 0x14181e, metalness: 0.85, roughness: 0.42 });
    const muro = new THREE.Mesh(new THREE.BoxGeometry(260, 0.7, 0.5), oscuro); muro.position.set(0, 0.35, -12); G.add(muro); this.lm = new THREE.MeshBasicMaterial({ color: 0x000000 }); const lz = new THREE.Mesh(new THREE.BoxGeometry(260, 0.07, 0.06), this.lm); lz.position.set(0, 0.62, -11.72); G.add(lz);
    this.anillo(G, metal, oscuro);
    // estelas en el aire, del anillo a la popa de VEGA
    this.estelas = [[0.55, 1.4, 0.5, 0x2f8cff, 1], [1.0, 0.9, 0.12, 0xdff0ff, 1.5], [1.5, 1.9, 0.09, 0x6fc0ff, 1.2], [0.75, 2.4, 0.1, 0xff8a3a, 1.2], [2.1, 0.2, 0.05, 0x9fd4ff, 0.8]].map(([y, z, w, col, k], i) => {
      const m = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uT: this.uT, uX: this.uVx, uC: { value: new THREE.Color(col).multiplyScalar(k * 1.6) }, uF: { value: i * 7.3 } }, vertexShader: `${LV}varying vec2 vU; varying float vX; void main(){ vU = uv; vX = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n${LP}}`,
        fragmentShader: `${LF}uniform float uT, uX, uF; uniform vec3 uC; varying vec2 vU; varying float vX; float h(float x){ return fract(sin(x * 91.7) * 43758.5); } float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(h(i), h(i + 1.0), f); }
          void main(){\n${LD} float q = (vU.y - 0.5) * 2.0, a = exp(-q * q * 9.0) * (1.0 - q * q), d = uX - vX; if (d < 0.0) discard; a *= exp(-d * 0.035) * (0.45 + 0.8 * n1(vX * 0.12 - uT * 7.0 + uF)) * smoothstep(0.0, 0.8, d); gl_FragColor = vec4(uC * a, 1.0); }` });
      const me = new THREE.Mesh(new THREE.PlaneGeometry(110, w), m); me.position.set(-20, y, z); me.frustumCulled = false; G.add(me); return me; });
    this.portaVega = new THREE.Group(); this.portaVega.position.set(-70, 0, 1.4); G.add(this.portaVega);
    this.motor = [[0.9, 0x5fb4ff, 2.6], [0.9, 0xffffff, 0.9]].map(([y, col, s]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: col, ...ADD })); m.scale.set(s * 1.6, s, 1); m.position.set(-2.7, y, 0); this.portaVega.add(m); return m; });
    this.naveG = new THREE.Group(); this.naveG.visible = false; E.add(this.naveG);
  }
  anillo(G, metal, oscuro) {
    const A = this.gate = new THREE.Group(); A.position.set(-16.5, 4.1, 0.6); A.rotation.y = Math.PI / 2; G.add(A);           // eje Z local = marcha
    this.seg = []; const luz = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });
    this.aroA = luz(0); this.aroB = luz(0); A.add(new THREE.Mesh(new THREE.TorusGeometry(5.15, 0.13, 12, 160), this.aroA)); const b = new THREE.Mesh(new THREE.TorusGeometry(5.72, 0.07, 10, 160), this.aroB); b.position.z = 0.7; A.add(b);
    // boca: tubos que se hunden hacia atrás
    this.costillas = []; for (let i = 0; i < 9; i++) { const R = 5.45 - i * 0.1, z = -0.6 - i * 1.5; const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.34, 8, 96), i % 2 ? oscuro : metal); t.position.z = z; t.scale.z = 1.6; A.add(t); const m = luz(0), l = new THREE.Mesh(new THREE.TorusGeometry(R - 0.36, 0.035, 6, 128), m); l.position.z = z + 0.7; A.add(l); this.costillas.push(m); }
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 5.2, 15, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x0c1016, metalness: 0.8, roughness: 0.5, side: THREE.DoubleSide })); tubo.rotation.x = Math.PI / 2; tubo.position.z = -7.6; A.add(tubo);
    // blindaje exterior: diez bloques desiguales con su lámpara ámbar
    const arco = (r0, r1, a, d) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, -a / 2, a / 2, false); s.absarc(0, 0, r0, a / 2, -a / 2, true); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -d / 2); return g; };
    const g1 = arco(5.85, 7.0, 0.5, 2.0), g2 = arco(5.9, 6.5, 0.6, 1.3), g3 = arco(6.95, 7.25, 0.26, 1.1), gl = arco(6.25, 6.42, 0.3, 0.06), gl2 = arco(6.12, 6.18, 0.5, 0.05);
    for (let i = 0; i < 12; i++) { const s = new THREE.Group(), gr = i % 3 !== 1; s.rotation.z = i / 12 * TAU + 0.13; s.add(new THREE.Mesh(gr ? g1 : g2, gr ? metal : oscuro)); if (gr) s.add(new THREE.Mesh(g3, oscuro)); const m = luz(0), l = new THREE.Mesh(gr ? gl : gl2, m); l.position.z = gr ? 1.12 : 0.76; s.add(l); A.add(s); this.seg.push({ s, m }); }
    this.luzA = new THREE.PointLight(0x3a9cff, 0, 40, 1.5); this.luzA.position.set(0, 0, 1.6); A.add(this.luzA); this.luzB = new THREE.PointLight(0xff9a4a, 0, 30, 1.6); this.luzB.position.set(5, 4, 4); A.add(this.luzB);
  }
  ponNave(src) {
    const k = this.k = 68, m = src.material.clone(); m.envMapIntensity = 0.8; m.emissiveIntensity = 1.6; const o = new THREE.Mesh(src.geometry, m); o.position.copy(src.position); o.quaternion.copy(src.quaternion); o.scale.copy(src.scale); o.frustumCulled = false;
    const c = new THREE.Group(); c.scale.setScalar(k); c.add(o); this.naveG.add(c); this.promo = new Promocion(c, this.own, this.glow, k * 1.9 / 2200); this.promo.uB.value = 0.5; this.N0 = V(-6, 74, -70); this.naveG.position.copy(this.N0);
  }
  // Una vez cargada la flota: VEGA, y arranca la apertura (o va directa a la escena final)
  listo({ vega, corta, alMenu }) {
    if (vega) { const m = vega.clone(true), fuera = []; m.traverse((o) => { if (o.isLight || o.userData.lod) fuera.push(o); else if (o.isMesh) { o.visible = true; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; } }); fuera.forEach((o) => o.parent?.remove(o)); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); const h = new THREE.Group(); h.add(m); h.rotation.y = Math.PI / 2; this.portaVega.add(h);
      h.scale.setScalar(0.64); this.portaVega.position.set(0, 0, 0); this.portaVega.rotation.set(0, 0, 0); this.pista.rotation.y = 0; this.pista.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(h); this.pista.rotation.y = this.giroPista; this.vegaLargo = b.max.x - b.min.x; h.position.y += 0.5 - b.min.y; h.position.x -= (b.max.x + b.min.x) / 2; this.vega = h; }
    this.alMenu = alMenu; this.p = 1; this.estado = 'prepara'; const ya = () => { if (this.estado !== 'prepara') return; this.estado = 'intro'; this.t = 0; if (corta || this.reducido || this.quiereSaltar) this.saltar(); };
    this.preparar().then(ya, ya);
  }
  // Todo lo que saldrá después se compila y se sube a la gráfica mientras el reactor sigue latiendo: antes ocurría
  // en plena animación y la primera carga daba tirones
  async preparar() {
    const plazo = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]), r = this.r; await plazo(this.nave, 8000); this.medidas();
    const vis = [this.pista, this.portaVega, this.naveG, ...this.estelas].map((o) => [o, o.visible]); vis.forEach(([o]) => { o.visible = true; });
    const a = r.getRenderTarget(); r.setRenderTarget(this.comp.renderTarget1);          // los programas dependen del destino: se compilan para el búfer, no para la pantalla
    let c = []; if (r.extensions.has('KHR_parallel_shader_compile')) { try { c = [r.compileAsync(this.E, this.camT), r.compileAsync(this.S, this.camS)]; } catch (e) { /* se compilarán al dibujar */ } }
    r.setRenderTarget(a); await plazo(Promise.all(c), 8000); if (!this.comp) return;
    for (const pose of [this.C1, V(40, 60, 60)]) {                                      // dos dibujos fuera de pantalla: texturas y reflejo
      this.camT.position.copy(pose); this.camT.lookAt(pose === this.C1 ? this.M1 : this.naveG.position); this.camT.updateMatrixWorld(); vis.forEach(([o]) => { o.visible = true; }); this.portaVega.position.x = 4;
      const b = r.getRenderTarget(); r.setRenderTarget(this.comp.renderTarget1); r.render(this.E, this.camT); r.setRenderTarget(b); await new Promise((k) => setTimeout(k, 60)); if (!this.comp) return;
    }
    vis.forEach(([o, v]) => { o.visible = v; });
  }
  saltar() { if (this.estado === 'prepara') this.quiereSaltar = true; if (this.estado !== 'intro') return; this.t = Math.max(this.t, T.fin); this.pv = 1; this.fundido = 1; }
  // Encuadre en el que el rótulo del casco cae justo sobre las letras del título
  encuadreRotulo(cam) {
    const W = innerWidth, H = innerHeight, b = this.img.getBoundingClientRect(), e = b.width / IMG.w, lw = (IMG.x1 - IMG.x0) * e, cx = b.left + (IMG.x0 + IMG.x1) / 2 * e, cy = b.top + (IMG.y0 + IMG.y1) / 2 * e, tv = Math.tan(cam.fov * Math.PI / 360), wW = ROT.w * this.k * W / lw, d = wW / (2 * tv * cam.aspect);
    const L = this.naveG.position.clone().add(V(ROT.x, ROT.y, ROT.z).multiplyScalar(this.k).applyAxisAngle(UP, this.naveG.rotation.y)); return L.add(V(-(cx / W - 0.5) * wW, (cy / H - 0.5) * wW / cam.aspect, d));
  }
  medidas() {
    // resolución propia: la de carrera puede estar rebajada por fluidez y aquí se veía a cuadros
    this.prMax ??= 2; const pr = Math.max(Math.min(1, devicePixelRatio), Math.min(devicePixelRatio, this.prMax, Math.sqrt(4.2e6 / (innerWidth * innerHeight))));
    if (this.prAntes === undefined) this.prAntes = this.r.getPixelRatio(); if (Math.abs(this.r.getPixelRatio() - pr) > 0.01) this.r.setPixelRatio(pr);
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y; if (this.comp && this.w === w && this.h === h) return;
    this.w = w; this.h = h; this.camS.aspect = this.camT.aspect = s.x / s.y; for (const c of [this.camS, this.camT]) { c.fov = 42 * (c.aspect < 1.5 ? 1 + (1.5 - c.aspect) * 0.5 : 1); c.updateProjectionMatrix(); }
    if (!this.comp) {
      this.comp = new EffectComposer(this.r, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })); this.comp.setPixelRatio(1); this.paso = new RenderPass(this.S, this.camS); this.comp.addPass(this.paso);
      this.comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vU; void main(){ vec3 c = texture2D(tDiffuse, vU).rgb; gl_FragColor = vec4(any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 60.0), 1.0); }' }));   // un píxel inválido, el bloom lo extiende a toda la imagen
      this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.55, 0.6, 0.82); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
      this.fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uB: { value: 0 }, uF: { value: 0 }, uN: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uB, uF, uN, uT; varying vec2 vU; void main(){ vec2 d = vU - 0.5; vec3 c = texture2D(tDiffuse, vU).rgb; if (uB > 0.002) { vec3 a = c; for (int i = 1; i < 10; i++) { float k = float(i) * 0.022 * uB; a += vec3(texture2D(tDiffuse, vU - d * k * 1.25).r, texture2D(tDiffuse, vU - d * k).g, texture2D(tDiffuse, vU - d * k * 0.8).b); } c = a / 10.0; }
          c *= 1.0 - 0.5 * smoothstep(0.3, 0.95, length(d * vec2(1.05, 1.0))); c += (fract(sin(dot(vU + fract(uT), vec2(12.9898, 78.233))) * 43758.5) - 0.5) * 0.022; c = mix(c, vec3(0.75, 0.88, 1.0), uF); gl_FragColor = vec4(c * (1.0 - uN), 1.0); }` }); this.comp.addPass(this.fin);
    }
    this.comp.setSize(w, h); this.bloom.setSize(w / 2, h / 2);
  }
  // Suelta los búferes grandes al salir del menú; al volver se rehacen solos
  dormir() { if (this.prAntes !== undefined) { this.r.setPixelRatio(this.prAntes); this.prAntes = undefined; } if (!this.comp) return; this.comp.renderTarget1.dispose(); this.comp.renderTarget2.dispose(); for (const p of this.comp.passes) p.dispose?.(); this.comp = null; this.reflejo.getRenderTarget().dispose(); this.paso = this.fin = this.bloom = null; }

  update(dt) {
    this.reloj += dt; const R = this.uT.value = this.reloj; this.pv += (this.p - this.pv) * Math.min(1, dt * 2.2); this.rat.lerp(this.raton, 1 - Math.exp(-dt * 3.2)); if (this.reducido) this.rat.set(0, 0, 0);
    if (this.estado === 'intro') { this.t += dt; if (this.t >= T.titulo && !this.puesto) { this.puesto = true; this.img.classList.add('on'); this.alTitulo?.(); } if (this.t >= T.menu && !this.menuDado) { this.menuDado = true; this.alMenu?.(); } if (this.t >= T.fin) this.estado = 'viva'; }
    const t = this.t; this.enCasa = t >= T.caida; this.fl = 0; this.bl = 0; if (this.fundido) this.fundido = Math.max(0, this.fundido - dt * 0.9);
    if (!this.enCasa) this.uSistema(Math.max(t, 0), dt, R); else this.uCasa(t, dt, R);
    this.fl += 0.9 * Math.exp(-(((t - T.caida) / 0.16) ** 2)); this.promo?.update(R);
  }
  uSistema(t, dt, R) {
    const abre = sst(0.1, 1.5, t), p = this.pv, c = this.camS, m = _m, q = _q, s = _s, pu = _a.set(this.rat.x * 0.9, this.rat.y * 0.7, 0.75).normalize();
    this.nucleo.uniforms.uA.value = 0.12 + 0.6 * p + 1.2 * abre + 0.05 * Math.sin(R * 1.7); this.fuego.intensity = 8 + 40 * p + 160 * abre; this.sol.rotation.y = R * 0.05;
    this.halo[0].material.opacity = 0.12 + 0.35 * p + 0.5 * abre; const lej = 1 - 0.8 * sst(T.retro, T.caida - 0.9, t); this.halo[0].material.opacity *= lej; this.halo[0].scale.setScalar(8 + 3 * p + 10 * abre * lej);
    const rot = _q2.setFromEuler(_e.set(R * 0.05, R * 0.11, 0)); this.dirs.forEach((d, i) => { const v = _v.copy(d).applyQuaternion(rot), f = this.fase[i], res = 0.5 + 0.5 * Math.sin(R * (0.5 + f * 0.7) + f * 40), cerca = Math.max(0, v.dot(pu) - 0.72) * 1.5;
      const obj = (f < p * 0.9 ? 0.1 + 0.34 * res * f : 0.015 * res) + cerca * 0.55 * (0.4 + p); this.alza[i] += (obj - this.alza[i]) * Math.min(1, dt * 2.5);
      const e = abre * (1.5 + 5 * f), rad = 1.56 + this.alza[i] + e; q.setFromUnitVectors(Z, v); s.setScalar(1 - 0.75 * abre); if (abre > 0) q.multiply(_q3.setFromEuler(_e.set(abre * f * 5, abre * f * 3, 0))); m.compose(v.multiplyScalar(rad), q, s); this.placas.setMatrixAt(i, m); });
    this.placas.instanceMatrix.needsUpdate = true; this.placas.visible = abre < 0.995; this.uOrb.value = sst(0.5, 3.0, t); this.planetas.forEach((o, i) => { o.scale.setScalar(Math.max(0.001, sst(0.7 + i * 0.09, 1.5 + i * 0.09, t))); o.rotation.y = R * 0.1; });
    const ant = _b.copy(c.position); if (t < T.retro) { const k = t / T.retro, e = k * k * (3 - 2 * k) * (0.35 + 0.65 * k); c.position.copy(this.r0).multiplyScalar(1 - 0.08 * p).lerp(this.r1, e); c.position.x += this.rat.x * 0.5 * (1 - e); c.position.y += this.rat.y * 0.35 * (1 - e); _t.set(0, -0.34 * (1 - e), 0); }
    else { const k = (t - T.retro) / (T.caida - T.retro), e = Math.pow(k, 1.9) * (1.35 - 0.35 * k); this.cae.getPoint(Math.min(1, e), c.position); _t.set(0, 0, 0).lerp(this.planetas[2].position, sst(0.1, 0.75, k)); }
    c.lookAt(_t); c.rotateZ(Math.sin(Math.min(1, t / T.caida) * Math.PI) * -0.16); const vel = _d.copy(c.position).sub(ant).divideScalar(Math.max(dt, 0.004)); if (t <= 0) vel.set(0, 0, 0);
    this.uVel.value.lerp(_d.copy(vel).multiplyScalar(-0.09).clampLength(0, 9), 0.35); this.uCam.value.copy(c.position); const v = vel.length(); this.uLin.value = 0.12 + 0.75 * cl(v / 34); this.bl = 0.75 * sst(6, 40, v) + 0.9 * sst(T.caida - 0.7, T.caida, t);
  }
  uCasa(t, dt, R) {
    const c = this.camT, N = this.naveG, hay = !!this.promo, fin = sst(T.grua, T.fin, t); N.visible = hay; this.pista.visible = t >= T.grua; const pos = _a, mira = _t;
    // cámara final, con el ratón
    const f = _b.copy(this.C1); f.x += this.rat.x * 1.5 + Math.sin(R * 0.13) * 0.35; f.y += this.rat.y * 0.55 + Math.sin(R * 0.17) * 0.12; f.y = Math.max(1.2, f.y); const fm = _d.copy(this.M1); fm.x += this.rat.x * 0.5; fm.y += this.rat.y * 0.25;
    if (t < T.fin && hay && t >= T.nave - 1) {
      const k = cl((t - T.caida) / (T.casa - T.caida)), e = 1 - Math.pow(1 - k, 2.6);           // llega deprisa y se posa
      N.position.copy(this.N0); N.rotation.set(0, ROT.giro, 0); const cas = _c.copy(this.encuadreRotulo(c));
      const a0 = _v.copy(this.N0).add(_s.set(150, 26, 210)); pos.copy(a0).lerp(cas, e); pos.y += Math.sin(e * Math.PI) * -16; mira.copy(this.N0).lerp(_s.copy(cas).setZ(cas.z - 100), sst(0.25, 1, e));
      if (t > T.grua) { const y = fin; const via = _s.set(4, 40, 34); const p0 = _v.copy(cas); pos.copy(p0).multiplyScalar((1 - y) * (1 - y)).addScaledVector(via, 2 * y * (1 - y)).addScaledVector(f, y * y); mira.copy(_s.copy(cas).setZ(cas.z - 100)).lerp(fm, sst(0.05, 0.95, y)); }
    } else { pos.copy(f); mira.copy(fm); }
    c.position.copy(pos); c.lookAt(mira); c.rotateZ(-0.12 * Math.sin(cl((t - T.caida) / (T.casa - T.caida)) * Math.PI));
    if (t < T.fin && hay) c.rotateZ(ROT.alabeo * sst(T.nave + 1, T.casa - 0.2, t) * (1 - fin));      // endereza el rótulo, que en el casco va en cuesta
    // la nave insignia se va al fondo y queda fondeada sobre el limbo
    if (hay) { const y = sst(T.grua - 0.1, T.fin + 0.6, t); if (y <= 0) N.scale.setScalar(1); if (y > 0) { N.position.copy(this.N0).lerp(_v.set(50 * c.aspect, 13, -150), y); N.rotation.set(0, ROT.giro * (1 - y) - 0.42 * y, 0.03 * y); } N.scale.setScalar(1 - 0.74 * y); N.position.y += Math.sin(R * 0.3) * 0.3 * y; }
    // encendido: segmento a segmento
    const en = sst(T.anillo - 0.2, T.anillo + 0.9, t); this.uEnc.value = en; const ru = this.reflejo.material.uniforms; ru.uT.value = R; ru.uE.value = en; this.lm.color.setRGB(0.15 * en, 0.7 * en, 2.4 * en);
    this.seg.forEach(({ m, s }, i) => { const k = sst(0, 0.18, t - T.anillo - i * 0.075), ch = t < T.anillo + 1.6 ? 0.6 + 0.4 * Math.sin(t * 70 + i) : 1; m.color.setRGB(2.5 * k * ch, 1.05 * k * ch, 0.24 * k * ch); s.position.z = (1 - k) * 0.7; });
    const pu = 1 + 0.12 * Math.sin(R * 1.4), paso = Math.exp(-(((t - T.vega) / 0.25) ** 2)); this.aroA.color.setRGB(0.25 * en * pu + paso, 1.1 * en * pu + paso * 2, 3.8 * en * pu + paso * 4); this.aroB.color.setRGB(2.6 * en, 1.15 * en, 0.3 * en); this.costillas.forEach((m, i) => { const k = en * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(R * 3 + i * 0.8), 3)); m.color.setRGB(0.12 * k, 0.6 * k, 1.9 * k); }); this.luzA.intensity = 260 * en + 900 * paso; this.luzB.intensity = 80 * en;
    // VEGA cruza el anillo y se clava en su sitio
    const x = t < T.vega - 0.5 ? -80 : (() => { const k = cl((t - T.vega + 0.5) / 1.7), e = 1 - Math.pow(1 - k, 4); return -80 + 84.6 * e; })(), P = this.portaVega; P.position.set(x + Math.sin(R * 0.5) * 0.25, Math.sin(R * 1.3) * 0.05, 1.4 + Math.sin(R * 0.37) * 0.15); P.rotation.set(Math.sin(R * 0.9) * 0.02, 0, Math.sin(R * 0.7) * 0.012); P.visible = t > T.vega - 0.6;
    this.uVx.value = ru.uX.value = P.position.x - (this.vegaLargo || 5) * 0.46; for (const e of this.estelas) e.visible = P.visible; this.motor.forEach((m, i) => { m.position.x = -(this.vegaLargo || 5) * 0.47; m.material.opacity = 0.75 + 0.2 * Math.sin(R * 31 + i * 2); });
    if (this.bloom) this.bloom.strength = 0.34 + 0.08 * fin;
    this.bl = 0.5 * Math.exp(-(((t - T.caida) / 0.5) ** 2)) + 0.3 * paso; this.fl = 0.38 * Math.exp(-(((t - T.titulo) / 0.14) ** 2)) + 0.12 * paso;
  }
  // Si no llega a unas 45 imágenes por segundo de forma sostenida, baja un poco la resolución de la cabecera (nunca por debajo de 1)
  regula() {
    const n = performance.now(), d = n - (this.ult || n); this.ult = n; if (this.estado === 'carga' || this.estado === 'prepara' || d > 250 || d <= 0) { this.ms = null; return; }
    this.ms = this.ms ? this.ms + (d - this.ms) * 0.04 : 16; if (this.ms > 22 && n - (this.baja || 0) > 1500 && this.prMax > 1) { this.prMax = Math.max(1, Math.min(this.prMax, this.r.getPixelRatio()) * 0.82); this.baja = n; this.ms = 16; }
  }
  render(dt) {
    this.regula(); this.medidas(); this.update(dt); const r = this.r, ex = r.toneMappingExposure, tm = r.toneMapping, sh = r.shadowMap.enabled; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    this.paso.scene = this.enCasa ? this.E : this.S; this.paso.camera = this.enCasa ? this.camT : this.camS; const u = this.fin.uniforms; u.uB.value = this.bl; u.uF.value = Math.min(0.92, this.fl); u.uT.value = this.reloj; u.uN.value = this.estado === 'carga' || this.estado === 'prepara' ? 1 - sst(0, 1.4, this.reloj) : (this.fundido || 0);
    this.comp.render(dt); r.toneMappingExposure = ex; r.toneMapping = tm;
  }
}
const _v = V(), _a = V(), _b = V(), _c = V(), _d = V(), _t = V(), _s = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler(), Z = V(0, 0, 1), UP = V(0, 1, 0);
