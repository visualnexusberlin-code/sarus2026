// BOSQUE de NUEVA ITAKA (dic. 2026, solo calidad completa). Sustituye a los árboles de planos cruzados con dibujo:
//  · junto a la pista, árboles con tronco, ramas y follaje de verdad (abeto y frondoso, dos variantes de cada uno);
//  · a lo lejos, la foto de esos mismos árboles en planos cruzados: misma forma y mismo color, sin salto de estilo;
//  · masas densas con claros, sotobosque en los lindes, rocas, hierba alta y flores en la franja que se ve desde la carrera.
// El follaje nunca voltea la normal por la cara trasera: era lo que dejaba una hoja blanca junto a otra negra.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const azar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Lienzo → textura con el color extendido a lo transparente (sin cerco negro en los niveles lejanos)
function textura(c, fondo) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, a = d[i + 3], k = a > 24 ? 1 : 0, f = fondo(x / w, y / h);
    for (let n = 0; n < 3; n++) o[j + n] = k ? d[i + n] : f[n];
    o[j + 3] = a;
  }
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// Atlas del follaje: rama de abeto (mitad izquierda), ramillete de hojas (arriba a la derecha) y corteza (abajo a la derecha)
function atlasFollaje(flor = false) {       // flor: el ramillete lleva pétalos claros, que el tinte de cada mata colorea
  const W = 1024, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), r = azar(71);
  g.lineCap = 'round';
  // rama: la base abajo, la punta arriba; ramillas a los lados con agujas
  const aguja = (x, y, a, l, k) => { g.strokeStyle = `rgb(${(52 + 26 * r()) * k | 0},${(92 + 34 * r()) * k | 0},${(50 + 20 * r()) * k | 0})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
  const eje = 256, y0 = 1016, y1 = 30;
  for (let i = 0; i < 46; i++) {
    const t = i / 45, y = y0 + (y1 - y0) * t, largo = 225 * Math.pow(1 - t, 0.62) * (0.72 + 0.28 * r()) * sst(-0.1, 0.12, t) + 14;
    for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * (1.02 - 0.35 * t + (r() - 0.5) * 0.2), n = Math.max(3, largo / 5 | 0);
      g.strokeStyle = 'rgb(74,58,40)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(eje, y); g.lineTo(eje + Math.cos(a) * largo, y + Math.sin(a) * largo); g.stroke();
      g.lineWidth = 2.7;
      for (let k = 0; k < n; k++) { const u = (k + r()) / n, px = eje + Math.cos(a) * largo * u, py = y + Math.sin(a) * largo * u, l = 15 * (1 - 0.45 * u) + 4, cl = 0.72 + 0.5 * u; aguja(px, py, a + 0.85, l, cl); aguja(px, py, a - 0.85, l, cl); if (k > n - 3) aguja(px, py, a, l, cl * 1.1); }
    }
  }
  g.strokeStyle = 'rgb(80,62,42)'; g.lineWidth = 6; g.beginPath(); g.moveTo(eje, W); g.lineTo(eje, y1 + 60); g.stroke();
  // ramillete de hojas: capas de fondo oscuras, las de delante claras
  g.save(); g.beginPath(); g.rect(516, 4, 504, 504); g.clip();
  for (let i = 0; i < 520; i++) {
    const t = i / 520, a = r() * TAU, q = Math.pow(r(), 0.6) * 222 * (0.86 + 0.14 * Math.sin(a * 5 + 1)), x = 768 + Math.cos(a) * q, y = 256 + Math.sin(a) * q, l = 15 + 11 * r(), k = 0.5 + 0.62 * t;
    g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 2.2);
    const pe = flor && t > 0.35 && r() < 0.8, kp = 0.7 + 0.45 * r();
    g.fillStyle = pe ? `rgb(${235 * Math.min(1, kp) | 0},${225 * Math.min(1, kp) | 0},${225 * Math.min(1, kp) | 0})` : `rgb(${(70 + 30 * r()) * k | 0},${(106 + 28 * r()) * k | 0},${(50 + 16 * r()) * k | 0})`;
    g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.62, l, 0); g.quadraticCurveTo(0, l * 0.62, -l, 0); g.fill();
    g.strokeStyle = `rgba(40,60,24,0.5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
  }
  g.restore();
  // corteza
  g.fillStyle = 'rgb(92,76,60)'; g.fillRect(512, 512, 512, 512);
  for (let i = 0; i < 900; i++) { const x = 512 + r() * 512, y = 512 + r() * 512, k = 0.55 + 0.75 * r(); g.strokeStyle = `rgba(${96 * k | 0},${80 * k | 0},${62 * k | 0},0.8)`; g.lineWidth = 2 + 5 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, Math.min(1023, y + 20 + 70 * r())); g.stroke(); }
  return textura(c, (u, v) => (u < 0.5 ? [58, 98, 54] : v < 0.5 ? (flor ? [190, 180, 180] : [80, 112, 54]) : [92, 76, 60]));
}

// Constructor de mallas de follaje: vértices con normal de volumen (no la del plano) y sombra propia en el color
class Malla {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(p, n, u, w, k) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, w); this.c.push(k, k, k); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  // tronco o rama gruesa entre dos puntos
  tubo(a, b, ra, rb, n = 6, k0 = 0.7, k1 = 0.8) {
    const d = b.clone().sub(a).normalize(), s = (Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP).clone().cross(d).normalize(), t = d.clone().cross(s), l = a.distanceTo(b); let prev = null;
    for (let i = 0; i <= n; i++) { const an = i / n * TAU, e = s.clone().multiplyScalar(Math.cos(an)).addScaledVector(t, Math.sin(an)), u = 0.52 + 0.46 * i / n;
      const x = this.v(a.clone().addScaledVector(e, ra), e, u, 0.01, k0), y = this.v(b.clone().addScaledVector(e, rb), e, u, Math.min(0.48, 0.01 + l * 0.06), k1);
      if (prev) this.i.push(prev[0], prev[1], x, x, prev[1], y); prev = [x, y]; }
  }
}

function abeto(sem, H = 21) {
  const m = new Malla(), r = azar(sem), incl = V((r() - 0.5) * 0.5, H, (r() - 0.5) * 0.5);
  m.tubo(V(0, -1.2, 0), incl.clone().multiplyScalar(0.55), 0.42, 0.24, 6, 0.55, 0.5); m.tubo(incl.clone().multiplyScalar(0.55), incl, 0.24, 0.03, 5, 0.5, 0.8);
  const pisos = 13; let giro = 0;
  for (let i = 0; i < pisos; i++) {
    const t = i / (pisos - 1), y = H * (0.1 + 0.87 * Math.pow(t, 0.92)), n = t < 0.35 ? 7 : t < 0.75 ? 6 : 4; giro += 1.1 + r();
    for (let k = 0; k < n; k++) {
      const a = giro + (k + (r() - 0.5) * 0.5) / n * TAU, L = (4.9 * Math.pow(1 - t, 0.8) + 0.75) * (0.78 + 0.4 * r()) * (t < 0.05 ? 0.8 : 1), an = L * 0.4 + 0.25;
      const h = V(Math.cos(a), 0, Math.sin(a)), lat = V(-h.z, 0, h.x), y1 = y + (r() - 0.5) * 0.7, cae = 0.2 + 0.32 * (1 - t);
      const P = (q) => V(incl.x * y1 / H, 0, incl.z * y1 / H).addScaledVector(h, L * q).setY(y1 + L * (0.1 * q - cae * q * q));     // arranca hacia arriba y cae
      const fila = (q, v, ko) => { const c = P(q), f = an * (q < 0.5 ? 1 : 0.92), pl = f * 0.42, no = (s) => h.clone().multiplyScalar(0.62).addScaledVector(lat, s * 0.42).addScaledVector(UP, 0.62).normalize();
        const osc = (0.34 + 0.66 * sst(0.05, 0.85, q)) * (0.72 + 0.32 * t);
        return [m.v(c.clone().addScaledVector(lat, -f).setY(c.y - pl), no(-1), 0.01, v, osc * 0.86), m.v(c, no(0), 0.25, v, osc * ko), m.v(c.clone().addScaledVector(lat, f).setY(c.y - pl), no(1), 0.49, v, osc * 0.86)]; };
      const q = [fila(0.02, 0.01, 1), ...(t < 0.3 ? [fila(0.55, 0.53, 1.06)] : []), fila(1, 0.985, 1.12)];
      for (let j = 0; j + 1 < q.length; j++) for (const s of [0, 1]) m.i.push(q[j][s], q[j][s + 1], q[j + 1][s], q[j + 1][s], q[j][s + 1], q[j + 1][s + 1]);
    }
  }
  return m.geo();
}

// Tarjetas de hojas repartidas en lóbulos; sirve para la copa del frondoso y para los arbustos
function hojas(m, lobulos, centro, n, tam, r, chato = 0.92) {
  const tot = lobulos.reduce((s, l) => s + l[1] * l[1], 0);
  for (const [c, R] of lobulos) for (let i = 0, q = Math.round(n * R * R / tot); i < q; i++) {
    const z = 1 - 2 * (i + r()) / q, a = i * 2.39996 + r() * 0.8, s = Math.sqrt(Math.max(0, 1 - z * z)), d = V(Math.cos(a) * s, z * chato, Math.sin(a) * s), p = c.clone().addScaledVector(d, R * (0.72 + 0.3 * r()));
    const fuera = p.clone().sub(centro), no = fuera.clone().normalize().multiplyScalar(0.55).addScaledVector(d, 0.45).addScaledVector(UP, 0.28).normalize();
    const eje = d.clone().add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.3)).normalize(), x = eje.clone().cross(Math.abs(eje.y) > 0.9 ? V(1, 0, 0) : UP).normalize(), y = x.clone().cross(eje), g = r() * TAU, w = tam * (0.75 + 0.5 * r());
    const X = x.clone().multiplyScalar(Math.cos(g) * w).addScaledVector(y, Math.sin(g) * w), Y = x.multiplyScalar(-Math.sin(g) * w).addScaledVector(y, Math.cos(g) * w);
    const ko = (0.5 + 0.5 * sst(-0.9, 0.8, d.y)) * (0.8 + 0.3 * r()), id = [];
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) id.push(m.v(p.clone().addScaledVector(X, sx).addScaledVector(Y, sy), no, 0.754 + sx * 0.236, 0.752 + sy * 0.236, ko));
    m.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
}
function frondoso(sem, H = 15) {
  const m = new Malla(), r = azar(sem), cruz = V((r() - 0.5) * 0.9, H * 0.3, (r() - 0.5) * 0.9), L = [];
  m.tubo(V(0, -1.2, 0), cruz, 0.52, 0.34, 7, 0.6, 0.6);
  const n = 7; for (let i = 0; i < n; i++) { const a = i / n * TAU + r(), q = i === 0 ? 0.6 : 3.1 + 1.3 * r(), y = i === 0 ? H * 0.82 : H * (0.46 + 0.26 * r()), c = V(Math.cos(a) * q, y, Math.sin(a) * q); L.push([c, i === 0 ? 2.9 : 2.3 + 0.9 * r()]); m.tubo(cruz, c, 0.24, 0.07, 4, 0.55, 0.45); }
  L.push([V(0, H * 0.6, 0), 3.3]);
  hojas(m, L, V(0, H * 0.52, 0), 200, 1.24, r); return m.geo();
}
function arbusto(sem) {
  const m = new Malla(), r = azar(sem), L = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); L.push([V(Math.cos(a) * 0.9 * (i ? 1 : 0), 0.65 + 0.4 * r(), Math.sin(a) * 0.9 * (i ? 1 : 0)), 0.8 + 0.4 * r()]); }
  hojas(m, L, V(0, 0.2, 0), 40, 0.52, r); return m.geo();
}

// Material de follaje: sin volteo de normal, borde suave que no se deshace de lejos y algo de luz que atraviesa la hoja
function follaje(map, sol, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.88, metalness: 0, vertexColors: true, envMapIntensity: 0.7 });
  m.alphaToCoverage = true; if (o.color) m.color.setRGB(...o.color);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSolB = { value: sol.clone().normalize() };
    if (o.brisa) {                                                  // brisa: todo el movimiento en la GPU; la base no se mueve, la copa sí, y cada árbol va a su tiempo
      sh.uniforms.uTB = o.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTB;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 bw = instanceMatrix[3].xz; float al = max(position.y, 0.0) / ${o.brisa[0].toFixed(1)}, rf = 0.6 + 0.4 * sin(uTB * 0.35 + dot(bw, vec2(0.006, 0.009))), fa = dot(bw, vec2(0.13, 0.17));
          transformed.x += al * al * ${o.brisa[1].toFixed(2)} * rf * sin(uTB * 1.1 + fa); transformed.z += al * al * ${(o.brisa[1] * 0.7).toFixed(2)} * rf * sin(uTB * 0.83 + fa * 1.7);
          transformed.y += ${o.brisa[2].toFixed(3)} * rf * sin(uTB * 2.3 + fa + position.x * 1.3 + position.z * 1.7) * min(1.0, length(position.xz)); }`);
    }
    if (o.vertice) sh.vertexShader = o.vertice(sh.vertexShader);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSolB;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 tx = vMapUv * vec2(textureSize(map, 0)); vec2 ax = dFdx(tx), ay = dFdy(tx); diffuseColor.a *= 1.0 + 0.28 * max(0.0, 0.5 * log2(max(dot(ax, ax), dot(ay, ay)))); }`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 sv = normalize((viewMatrix * vec4(uSolB, 0.0)).xyz); float tr = pow(max(dot(-normalize(vViewPosition), sv), 0.0), 3.0), env = 0.5 + 0.5 * dot(normal, sv);
          totalEmissiveRadiance += diffuseColor.rgb * (vec3(${(o.relleno ?? 0.2).toFixed(2)}) * (0.6 + 0.4 * env) + vec3(0.75, 0.8, 0.35) * tr * 0.55); }`);
  };
  m.customProgramCacheKey = () => 'bosque' + (o.key || '');
  return m;
}

// Foto de los árboles para la versión lejana: 4 vistas en una textura (color con su sombra propia, sin luz del sol)
function fotografiar(renderer, piezas, map) {
  const N = piezas.length, W = 256, H = 512, rt = new THREE.WebGLRenderTarget(W * N, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  rt.texture.anisotropy = 4;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, 0.1, 100), bas = new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.NoBlending, depthWrite: false, toneMapped: false })); fondo.position.z = -60; fondo.renderOrder = -1;
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt); renderer.autoClear = false; renderer.clear(); rt.scissorTest = true;
  piezas.forEach((p, i) => {
    const me = new THREE.Mesh(p.geo, bas); sc.clear(); sc.add(fondo, me); fondo.material.color.setRGB(...p.fondo);
    bas.map = p.map || map; cam.left = -p.w / 2; cam.right = p.w / 2; cam.top = p.h; cam.bottom = 0; cam.position.set(0, 0, 30); cam.updateProjectionMatrix();
    rt.viewport.set(i * W, 0, W, H); rt.scissor.set(i * W, 0, W, H); renderer.setRenderTarget(rt); renderer.render(sc, cam);
  });
  rt.scissorTest = false; rt.viewport.set(0, 0, W * N, H); renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sa;
  bas.dispose(); fondo.geometry.dispose(); fondo.material.dispose(); return rt;
}
function cruz(w, h, u0, u1) {      // tres planos con la foto; normales de volumen
  const m = new Malla(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + 0.2, d = V(Math.cos(a), 0, Math.sin(a)), id = [];
    for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) id.push(m.v(d.clone().multiplyScalar(s * w / 2).setY(y * h), d.clone().multiplyScalar(s * 0.5).setY(0.55 + 0.35 * y).normalize(), s < 0 ? u0 : u1, y, 1));
    m.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
  return m.geo();
}

// Hierba alta y flores: cuatro matas en una tira
function atlasHierba() {
  const C = 256, H = 256, c = document.createElement('canvas'); c.width = C * 4; c.height = H; const g = c.getContext('2d'), r = azar(29); g.lineCap = 'round';
  for (let v = 0; v < 4; v++) { const seca = v === 1, flor = v > 1; g.save(); g.beginPath(); g.rect(v * C + 2, 0, C - 4, H); g.clip();
    for (let i = 0; i < 95; i++) { const x = v * C + C * (0.5 + (r() - 0.5) * 0.62), l = H * (0.35 + 0.55 * r()) * (seca ? 1 : 0.85), dx = (r() - 0.5) * 110, k = 0.6 + 0.55 * r();
      g.strokeStyle = seca ? `rgb(${146 * k | 0},${142 * k | 0},${92 * k | 0})` : `rgb(${92 * k | 0},${132 * k | 0},${54 * k | 0})`; g.lineWidth = 2.5 + 3 * r(); g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + dx * 0.25, H - l * 0.6, x + dx, H - l); g.stroke();
      if (seca && i % 3 === 0) { g.lineWidth = 7; g.beginPath(); g.moveTo(x + dx, H - l); g.lineTo(x + dx * 0.92, H - l + 20); g.stroke(); }
      if (flor && i % 6 === 0) { g.fillStyle = v === 2 ? (r() < 0.5 ? 'rgb(240,238,226)' : 'rgb(236,200,70)') : (r() < 0.6 ? 'rgb(176,128,206)' : 'rgb(206,86,70)'); g.beginPath(); g.arc(x + dx, H - l + 6, 7 + 4 * r(), 0, TAU); g.fill(); } }
    g.restore(); }
  return textura(c, (u) => (u > 0.25 && u < 0.5 ? [160, 145, 84] : [88, 126, 52]));
}

// ctx: { world, own, renderer, track, ground, c: centro, R: radio, spots: sitios ocupados [x, z, r], fbm, sol, enterrado(s) }
export function buildBosque({ world, own, renderer, track, ground, c, R, spots, fbm, sol, enterrado, uT }) {
  const t0 = performance.now(), r = azar(4211), lc = {}, P = V(0, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(1, 1, 1), tint = new THREE.Color();
  // densidad del bosque: 0 prado, 1 bosque cerrado; claros recortados con un segundo ruido
  const densidad = (x, z) => { const f = fbm(x * 0.0024 + 9, z * 0.0024, 3), cl = fbm(x * 0.009 + 40, z * 0.009 + 7, 2); return sst(0.45, 0.56, f) * (1 - 0.92 * sst(0.56, 0.66, cl)); };
  const libre = (x, z, m) => !spots.some(([a, b, p]) => Math.hypot(a - x, b - z) < p + m);
  const map = atlasFollaje(); own.push(map);
  const esp = [
    { geo: abeto(5), w: 11.6, h: 21.4, fondo: [0.02, 0.055, 0.02] }, { geo: abeto(77, 18), w: 11.6, h: 18.4, fondo: [0.02, 0.055, 0.02] },
    { geo: frondoso(9), w: 13.6, h: 16.4, fondo: [0.07, 0.12, 0.03] }, { geo: frondoso(131, 13), w: 13.6, h: 14.4, fondo: [0.07, 0.12, 0.03] },
  ];
  const foto = fotografiar(renderer, esp, map); own.push(foto);
  const cerca = [[], [], [], []], lejos = [[], [], [], []], pies = [], bajos = [], rocas = [];
  const NEAR = 95;   // m a la pista: más allá, la foto
  const pon = (L, x, y, z, s, sy, k, giro, inc = 0) => L.push([x, y, z, s, sy, k, giro, inc]);
  // árboles: tanteo uniforme en la isla, aceptado según la densidad; algún ejemplar suelto en el prado
  const quiero = 11500; let n = 0;
  for (let i = 0; i < quiero * 7 && n < quiero; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * (R - 160), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, de = densidad(x, z), az = r(), va = r(), sr = r(), gi = r() * TAU, k = r();
    if (az > de * 0.95 + 0.012) continue;
    track.locate(P.set(x, ground(x, z), z), lc); const dp = lc.far ? 1e4 : lc.dist; if (dp < 46 || !libre(x, z, 12)) continue;
    const linde = de < 0.75, fr = va < (linde ? 0.6 : 0.1), t = (fr ? 2 : 0) + (sr < 0.5 ? 0 : 1), s = (0.62 + 0.62 * sr) * (linde ? 0.88 : 1.08), y = ground(x, z) - 0.3;
    pon(dp < NEAR ? cerca[t] : lejos[t], x, y, z, s, s * (0.88 + 0.28 * va), k, gi, 0.03); pies.push(x, y + 0.5, z, s * (fr ? 10 : 8)); n++;
  }
  // franja de la carrera: recorre la pista por los dos lados
  const F = track.frame(), hierba = [];
  const lado = (s, d) => { track.sample(s, F); return [F.pos.x + F.right.x * d, F.pos.z + F.right.z * d]; };
  const vale = (x, z, min) => { track.locate(P.set(x, ground(x, z), z), lc);   // con la cota real: en las colinas, a cota 0 encontraba otro tramo
    return !lc.far && lc.dist > min && !enterrado(lc.s) && libre(x, z, 2); };
  for (let i = 0; i < 5200; i++) {                                         // sotobosque: denso en los lindes
    const [x, z] = lado(r() * track.length, (r() < 0.5 ? -1 : 1) * (30 + 100 * r())), de = densidad(x, z), a = r(), b = r(), g = r() * TAU, k = r();
    if (a > 0.1 + 0.9 * de * (1.25 - 0.5 * de) || !vale(x, z, 30)) continue; const s = 0.7 + 1.1 * b * b; pon(bajos, x, ground(x, z) - 0.2, z, s, s * (0.8 + 0.4 * k), k, g); pies.push(x, ground(x, z) + 0.35, z, s * 2.3);
  }
  for (let i = 0; i < 260; i++) {                                          // rocas en grupos
    const [x0, z0] = lado(r() * track.length, (r() < 0.5 ? -1 : 1) * (32 + 90 * r())), m = 1 + (r() * 4 | 0);
    for (let j = 0; j < m; j++) { const x = x0 + (r() - 0.5) * 9, z = z0 + (r() - 0.5) * 9, b = r(), g = r() * TAU, k = r(); if (!vale(x, z, 29)) continue; const s = (0.5 + 2.4 * b * b * b) * (j ? 0.6 : 1); pon(rocas, x, ground(x, z) + s * 0.1, z, s, s * (0.5 + 0.35 * k), k, g, 0.4); pies.push(x, ground(x, z) + 0.35, z, s * 2.2); }
  }
  for (let i = 0; i < 74000; i++) {                                        // hierba alta: manchas, más cerrada junto al muro
    const u = r(), d = 21 + 52 * u * u, [x, z] = lado(r() * track.length, (r() < 0.5 ? -1 : 1) * d), a = r(), b = r(), g = r() * TAU, k = r();
    if (a > 0.25 + 0.75 * sst(0.4, 0.58, fbm(x * 0.03 + 3, z * 0.03, 2)) || !vale(x, z, 20.5)) continue;
    const s = 0.55 + 0.6 * b; pon(hierba, x, ground(x, z) - 0.05, z, s * 1.35, s * (0.7 + 0.5 * k), k, g);
  }

  const { mallas, alcance, update, sombras } = siembra(world, own, 'ITAKA', () => ml);
  const verdeA = (k) => tint.setRGB(0.8 + 0.35 * k, 0.88 + 0.24 * ((k * 5.1) % 1), 0.86 + 0.2 * ((k * 3.7) % 1));
  const verdeF = (k) => (k > 0.94 ? tint.setRGB(1.35, 0.98, 0.6) : tint.setRGB(0.72 + 0.34 * k, 0.82 + 0.2 * ((k * 5.1) % 1), 0.84));   // algún ejemplar en ocre
  const mc = follaje(map, sol, { color: [1.55, 1.55, 1.5], key: 'C', uT, brisa: [20, 0.45, 0.07] }), ml = follaje(foto.texture, sol, { color: [1.75, 1.75, 1.7], key: 'L', relleno: 0.24, uT, brisa: [20, 0.45, 0] }); own.push(mc, ml);
  esp.forEach((s, i) => {
    const cz = cruz(s.w, s.h, (i + 0.004) / 4, (i + 0.996) / 4); own.push(cz);
    alcance.push([mallas(cerca[i], s.geo, mc, 'árboles cerca', i < 2 ? verdeA : verdeF, true), 210, cz]);
    mallas(lejos[i], cz, ml, 'árboles lejos', i < 2 ? verdeA : verdeF);
  });
  alcance.push([mallas(bajos, arbusto(17), mc, 'sotobosque', verdeF, true), 420]);
  { // rocas: canto roto, musgo por arriba
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), h = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7) * 43758.5, k = 0.74 + 0.42 * (h - Math.floor(h)); p.setXYZ(i, v.x * k * 1.25, v.y * k, v.z * k); }
    g.computeVertexNormals(); const nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const mu = sst(0.45, 0.85, nn.getY(i)); col.push(0.2 + (0.13 - 0.2) * mu, 0.195 + (0.19 - 0.195) * mu, 0.18 + (0.07 - 0.18) * mu); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex([...Array(p.count).keys()]);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }); own.push(m);
    mallas(rocas, g, m, 'rocas', (k) => tint.setScalar(0.8 + 0.5 * k), true);
  }
  { // hierba: dos planos cruzados; encoge al alejarse para no hacer ruido
    const m = new Malla(); for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2 + 0.3, d = V(Math.cos(a), 0, Math.sin(a)), id = []; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) id.push(m.v(d.clone().multiplyScalar(s * 0.95).setY(y * 1.05), V(0, 1, 0), s < 0 ? 0.01 : 0.99, y * 0.98 + 0.005, 0.68 + 0.4 * y)); m.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
    const tx = atlasHierba(), mt = follaje(tx, sol, { color: [1.4, 1.4, 1.25], key: 'H', relleno: 0.16, uT, brisa: [1, 0.12, 0], vertice: (s) => s
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n { float h = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453), zf = fract(sin(dot(floor(instanceMatrix[3].xz / 16.0), vec2(39.3, 11.1))) * 9631.7); float cel = h < 0.7 ? 0.0 : (zf < 0.45 ? 1.0 : zf < 0.75 ? 2.0 : 3.0); vMapUv.x = (vMapUv.x + cel) * 0.25; }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed *= 1.0 - smoothstep(130.0, 230.0, distance(instanceMatrix[3].xyz, cameraPosition));') });
    own.push(tx, mt); alcance.push([mallas(hierba, m.geo(), mt, 'hierba', (k) => tint.setRGB(0.85 + 0.3 * k, 0.9 + 0.2 * k, 0.85)), 235]);
  }
  sombras(pies);
  // mapa de densidad para el suelo: bajo el bosque, mantillo oscuro
  const S = 256, d = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) d[(j * S + i) * 4] = 255 * densidad(c.x + ((i + 0.5) / S * 2 - 1) * R, c.z + ((j + 0.5) / S * 2 - 1) * R);
  const suelo = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); suelo.minFilter = suelo.magFilter = THREE.LinearFilter; suelo.needsUpdate = true; own.push(suelo);
  const cta = (L) => L.reduce((s, a) => s + a.length, 0);
  console.info(`[SRS] NUEVA ITAKA: bosque ${cta(cerca)} árboles cerca · ${cta(lejos)} lejos · ${bajos.length} arbustos · ${rocas.length} rocas · ${hierba.length} matas · abeto ${esp[0].geo.index.count / 3 | 0} y frondoso ${esp[2].geo.index.count / 3 | 0} triángulos · ${(performance.now() - t0).toFixed(0)} ms`);
  return { suelo, c, R, update };
}

// Siembra común: mallas instanciadas, sombra al pie y alcance por celdas. lejana(): material de las fotos
function siembra(world, own, fase, lejana) {
  const P = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(1, 1, 1), alcance = [];   // [malla, distancia hasta la que se dibuja, versión lejana]
  const mallas = (L, geo, mat, nombre, col, sombra) => {
    if (!L.length) { geo.dispose(); return null; }
    const im = new THREE.InstancedMesh(geo, mat, L.length); im.name = `${fase} | ${nombre}`;
    L.forEach(([x, y, z, s, sy, k, g, inc], i) => { im.setMatrixAt(i, m4.compose(P.set(x, y, z), q.setFromEuler(e.set((k - 0.5) * 2 * inc, g, (((k * 7.3) % 1) - 0.5) * 2 * inc)), sc.set(s, sy, s))); im.setColorAt(i, col(k)); });
    im.computeBoundingSphere(); im.castShadow = !!sombra; im.receiveShadow = true; im.userData.chunkInst = true; world.add(im); own.push(geo); return im;
  };
  // lo mismo, repartido en celdas de c metros con su alcance: donde la vegetación es una hilera larga, el troceado general sale demasiado grueso
  const celdas = (c, L, geo, mat, nombre, col, sombra, d, cz) => { const g = new Map(); for (const a of L) { const k = Math.floor(a[0] / c) + ':' + Math.floor(a[2] / c); g.get(k)?.push(a) || g.set(k, [a]); } for (const l of g.values()) { const im = mallas(l, geo, mat, nombre, col, sombra); im.userData.chunkInst = false; alcance.push([im, d, cz]); } };
  // sombra de contacto: [x, y, z, radio, …]
  const sombras = (pies) => {
    const G = 64, cv = document.createElement('canvas'); cv.width = cv.height = G; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.36)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, G, G);
    const st = new THREE.CanvasTexture(cv), sg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sm = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); own.push(st, sg, sm);
    const k = pies.length / 4, im = new THREE.InstancedMesh(sg, sm, k); q.identity();
    for (let i = 0; i < k; i++) { const w = pies[i * 4 + 3]; im.setMatrixAt(i, m4.compose(P.set(pies[i * 4] + w * 0.12, pies[i * 4 + 1], pies[i * 4 + 2] + w * 0.12), q, sc.set(w * 1.5, 1, w * 1.4))); }
    im.computeBoundingSphere(); im.renderOrder = 1; im.userData.chunkInst = true; im.name = 'treeShade'; world.add(im);
  };
  // Alcance por celdas (el mundo se trocea después de construirlo, chunks.js): cada celda se dibuja entera solo si la cámara
  // está cerca; más allá, los árboles pasan a su foto (mismas instancias, sin copiar nada) y la hierba y los arbustos se apagan.
  // Una malla demasiado pequeña para trocearse cuenta como una sola celda.
  let lista = null; const q3 = V();
  const update = (camera) => {
    if (!lista) { lista = []; for (const [im, d, cz] of alcance) { if (!im) continue; const tro = im.userData.chunked; for (const o of tro ? [...im.children] : [im]) { let f = null;
      if (cz) { f = new THREE.InstancedMesh(cz, lejana(), o.count); f.instanceMatrix = o.instanceMatrix; f.instanceColor = o.instanceColor; f.boundingSphere = o.boundingSphere; f.name = `${fase} | árboles a foto`; f.receiveShadow = true; f.matrixAutoUpdate = false; f.visible = false; (tro ? im : im.parent).add(f); }
      lista.push([o, d, f]); } } }
    camera.getWorldPosition(q3);
    for (const [o, d, f] of lista) { const u = q3.distanceTo(o.boundingSphere.center) - o.boundingSphere.radius, on = u < d + (o.visible ? 25 : 0); o.visible = on; if (f) { f.visible = !on; f.count = o.count; } }
  };
  return { mallas, celdas, alcance, update, sombras };
}

// ── ARCADIA (27 dic. 2026): costa mediterránea ── cipreses, pinos piñoneros, olivos y adelfas en lugar de conos y bolas
function cipres(sem, H = 17) {
  const m = new Malla(), r = azar(sem); m.tubo(V(0, -1.5, 0), V(0, H * 0.5, 0), 0.34, 0.16, 5, 0.6, 0.5); let g = 0;
  for (let i = 0; i < 11; i++) { const t = i / 10, y = H * (0.05 + 0.8 * t), R = 1.75 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * (1 - t) * 0.62 + 0.1)), 0.9) * (1 - 0.72 * t * t), n = i > 8 ? 4 : 6; g += 1.3;
    for (let k = 0; k < n; k++) { const a = g + (k + (r() - 0.5) * 0.4) / n * TAU, h = V(Math.cos(a), 0, Math.sin(a)), l = V(-h.z, 0, h.x), L = H * 0.19 * (0.85 + 0.3 * r()), w = 0.95 * (1 - 0.45 * t), b = h.clone().multiplyScalar(R * 0.72).setY(y), p = h.clone().multiplyScalar(R * 0.98 - L * 0.05).setY(y + L), no = (s) => h.clone().multiplyScalar(0.85).addScaledVector(l, s * 0.35).addScaledVector(UP, 0.3).normalize(), id = [];
      for (const [c, v, ko, ww] of [[b, 0.02, 0.5, w], [p, 0.98, 1.08, w * 0.8]]) for (const s of [-1, 1]) id.push(m.v(c.clone().addScaledVector(l, s * ww), no(s), s < 0 ? 0.01 : 0.49, v, ko * (0.85 + 0.25 * t)));
      m.i.push(id[0], id[1], id[2], id[2], id[1], id[3]); } }
  return m.geo();
}
function pinonero(sem, H = 14) {
  const m = new Malla(), r = azar(sem), inc = V((r() - 0.5) * 2.6, 0, (r() - 0.5) * 2.6), cr = inc.clone().multiplyScalar(0.8).setY(H * 0.62), L = [];
  m.tubo(V(0, -1.5, 0), inc.clone().multiplyScalar(0.35).setY(H * 0.33), 0.55, 0.4, 7, 0.75, 0.8); m.tubo(inc.clone().multiplyScalar(0.35).setY(H * 0.33), cr, 0.4, 0.28, 6, 0.8, 0.6);
  for (let i = 0; i < 7; i++) { const a = i * TAU / 6 + r() * 0.5, q = i === 6 ? 0.2 : 3.6 + 1.5 * r(), c = V(inc.x + Math.cos(a) * q, H * (0.84 + 0.06 * r() + (i === 6 ? 0.05 : 0)), inc.z + Math.sin(a) * q); L.push([c, 2.7 + 0.8 * r()]); m.tubo(cr, c.clone().setY(c.y - 0.7), 0.2, 0.07, 4, 0.6, 0.45); }
  hojas(m, L, V(inc.x, H * 0.72, inc.z), 190, 1.15, r, 0.42); return m.geo();
}
// Jardineras del viaducto: ARCADIA corre a cientos de metros del suelo, así que el verde sube a la pista. Cajones marfil por fuera
// del muro, en tramos con aire entre ellos: flor y arbusto desbordando, cipreses solo en las rectas (en curva taparían la vista)
// y verde colgando hacia abajo, que se ve desde los niveles inferiores. No invaden la calzada.
function jardineras({ world, own, track, evita, r, cerca, flor, bajos, cuelga }) {
  const L = track.length, F = track.frame(), F2 = track.frame(), malla = [], luz = [], idx = [], idl = [], H = 1.5, G = V(), otros = []; let n = 0;
  for (let s = 0; s < L; s += 24) { track.sample(s, F2); otros.push([s, F2.pos.x, F2.pos.y, F2.pos.z]); }
  const dif = (a, b) => { const d = Math.abs(a - b) % L; return Math.min(d, L - d); };
  const choca = (p, s) => otros.some(([q, x, y, z]) => dif(q, s) > 130 && Math.abs(y - p.y) < 34 && (x - p.x) ** 2 + (z - p.z) ** 2 < 44 * 44);
  const fuera = (s) => dif(s, 0) < 170 || evita.some((e) => e && s > e[0] - 45 && s < e[1] + 45);
  for (const lado of [-1, 1]) { let s = 180 + r() * 60; while (s < L - 180) {
    const tramo = 3 + (r() * 6 | 0);                                                  // de tres a ocho cajones seguidos, y luego aire
    for (let k = 0; k < tramo; k++, s += 41) {
      const len = 34; if (fuera(s) || fuera(s + len)) continue; track.sample(s + len / 2, F); if (F.up.y < 0.92 || choca(F.pos, s)) continue;
      const base = malla.length / 3, bl = luz.length / 3, N = 4, x0 = (q) => 16.8 * track.wAt(q) + 1.9;
      for (let j = 0; j <= N; j++) { const q = s + len * j / N; track.sample(q, F2); const X = x0(q); for (const [dx, h] of [[0, H], [2.6, H], [2.1, -0.4], [0.3, -0.4]]) { G.copy(F2.pos).addScaledVector(F2.right, lado * (X + dx)).addScaledVector(F2.up, h); malla.push(G.x, G.y, G.z); } for (const h of [H - 0.34, H - 0.48]) { G.copy(F2.pos).addScaledVector(F2.right, lado * (X + 2.62)).addScaledVector(F2.up, h); luz.push(G.x, G.y, G.z); } }
      const cara = (a, b, c, d) => (lado > 0 ? idx.push(a, b, c, c, b, d) : idx.push(a, c, b, c, d, b));
      for (let j = 0; j < N; j++) { for (let e = 0; e < 4; e++) { const f = (e + 1) % 4, a = base + j * 4; cara(a + e, a + f, a + 4 + e, a + 4 + f); } const a = bl + j * 2; idl.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); }
      { const a = base, b = base + N * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3, a, a + 2, a + 1, a, a + 3, a + 2, b, b + 2, b + 1, b, b + 3, b + 2, b, b + 1, b + 2, b, b + 2, b + 3); }
      const recta = Math.abs(F.kappa) < 0.0016 && r() < 0.75, tono = r();                // un color de flor por cajón
      for (let q = s + 1.4; q < s + len - 1; q += 2.5) { track.sample(q, F2); const X = x0(q), pon = (Q, dx, h, e, ey) => { G.copy(F2.pos).addScaledVector(F2.right, lado * (X + dx)).addScaledVector(F2.up, h); Q.push([G.x, G.y, G.z, e, ey, Q === flor ? tono : r(), r() * TAU, 0.06]); };
        const i = Math.round((q - s) / 2.5); if (recta && i % 4 === 2) pon(cerca[0], 1.3, H + 0.9, 0.5 + 0.12 * r(), 0.52 + 0.14 * r()); else pon(r() < 0.42 ? flor : bajos, 1.3 + (r() - 0.5) * 0.5, H - 0.35, 0.62 + 0.25 * r(), 0.55 + 0.3 * r());
        if (r() < 0.8) { G.copy(F2.pos).addScaledVector(F2.right, lado * (X + 2.45)).addScaledVector(F2.up, H - 0.1); cuelga.push([G.x, G.y, G.z, 0.8 + 0.5 * r(), 0.7 + 0.9 * r(), r() < 0.35 ? tono * 0.0 + 0.95 : r() * 0.9, Math.atan2(F2.right.x * lado, F2.right.z * lado), 0]); } }
      n++;
    }
    s += 90 + r() * 220;
  } }
  if (!n) return 0;
  const hacer = (p, i, m, nom) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); const h = g.toNonIndexed(); g.dispose(); h.computeVertexNormals(); h.setIndex([...Array(h.attributes.position.count).keys()]); const me = new THREE.Mesh(h, m); me.name = nom; me.receiveShadow = true; world.add(me); own.push(h, m); return me; };
  hacer(malla, idx, new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.55, metalness: 0.08 }), 'ARCADIA | jardineras'); hacer(luz, idl, new THREE.MeshStandardMaterial({ color: 0x0b1a1a, emissive: 0x7ff5ea, emissiveIntensity: 1.4, roughness: 0.4 }), 'ARCADIA | luz de jardineras');
  return n;
}
// verde que cuelga: tiras de hoja que caen por el costado del cajón (eje Z local = hacia fuera)
function colgante(sem) {
  const m = new Malla(), r = azar(sem);
  for (let k = 0; k < 6; k++) { const x = -1.5 + k * 0.6 + (r() - 0.5) * 0.4, L = 2.2 + 3.4 * r(), w = 0.75 + 0.35 * r(), z = 0.15 + 0.25 * r(), N = 2; let a = null; for (let j = 0; j <= N; j++) { const t = j / N, y = 0.35 - L * t, zz = z + 0.45 * Math.sin(t * 2.2), n = V(0, 0.35 - 0.2 * t, 1).normalize(), q = [-1, 1].map((s) => m.v(V(x + s * w * (1 - 0.45 * t), y, zz), n, s < 0 ? 0.02 : 0.48, 0.03 + 0.95 * t, 0.62 + 0.45 * t)); if (a) m.i.push(a[0], q[0], a[1], a[1], q[0], q[1]); a = q; } }
  return m.geo();
}
export function buildCosta({ world, own, renderer, track, evita = [], sitios, jardin = [], orilla, sol }) {
  const t0 = performance.now(), r = azar(977), uT = { value: 0 }, tint = new THREE.Color(), map = atlasFollaje(), mapF = atlasFollaje(true); own.push(map, mapF);
  const pin = [0.03, 0.065, 0.02], esp = [{ geo: cipres(3), w: 5.4, h: 17.6, fondo: pin }, { geo: pinonero(8), w: 18, h: 15.4, fondo: [0.07, 0.12, 0.03] }, { geo: pinonero(41, 12), w: 18, h: 13.4, fondo: [0.07, 0.12, 0.03] }, { geo: frondoso(23, 9.5), w: 14, h: 11.4, fondo: [0.07, 0.12, 0.03] }, { geo: arbusto(17), w: 4.6, h: 2.8, fondo: [0.07, 0.12, 0.03] }, { geo: arbusto(29), w: 4.6, h: 2.8, fondo: [0.45, 0.42, 0.42], map: mapF }];
  const foto = fotografiar(renderer, esp, map); own.push(foto);
  const cerca = [[], [], [], []], lejos = [[], [], [], []], bajos = [], flor = [], hierba = [], pies = [];
  for (const { p, dist } of sitios) {
    const a = r(), k = r(), g = r() * TAU, s = 0.75 + 0.6 * r(), y = p.y - 0.35;
    if (a > 0.86) { (k < 0.45 ? flor : bajos).push([p.x, y, p.z, 1.3 * s, 1.2 * s, k, g, 0.05]); pies.push(p.x, p.y + 0.35, p.z, s * 4); continue; }
    const t = a < 0.33 ? 0 : a < 0.5 ? 1 : a < 0.64 ? 2 : 3; (dist < 110 ? cerca : lejos)[t].push([p.x, y, p.z, s, s * (0.88 + 0.3 * k), k, g, 0.02]); pies.push(p.x, p.y + 0.35, p.z, s * [4, 10, 10, 8][t]);
  }
  // jardines en altura de las torres: árboles del tamaño que ya tenían, siempre como foto (se ven a cientos de metros)
  for (const { x, y, z, s } of jardin) { const a = r(), t = a < 0.25 ? 0 : a < 0.6 ? 1 : 3; const h = s * 2.3 / esp[t].h; lejos[t].push([x, y, z, h * (t ? 1 : 1.25), h * (t ? 1 : 1.35), r(), r() * TAU, 0]); }
  for (const { p, dist } of orilla) { const a = r(), k = r(), g = r() * TAU; if (a < 0.07) { (k < 0.5 ? flor : bajos).push([p.x, p.y - 0.2, p.z, 0.8 + 0.8 * k, 0.8 + 0.7 * r(), r(), g, 0.05]); pies.push(p.x, p.y + 0.35, p.z, 2.6); } else if (dist < 90) { const s = 0.7 + 0.7 * r(); hierba.push([p.x, p.y - 0.05, p.z, s * 1.4, s, k, g, 0.03]); } }
  const cuelga = [], cajones = jardineras({ world, own, track, evita, r, cerca, flor, bajos, cuelga });
  let ml = null; const { mallas, celdas, alcance, update, sombras } = siembra(world, own, 'ARCADIA', () => ml);
  const mc = follaje(map, sol, { color: [1.12, 1.12, 1.02], key: 'AC', relleno: 0.05, uT, brisa: [16, 0.5, 0.07] }); ml = follaje(foto.texture, sol, { color: [1.25, 1.25, 1.12], key: 'AL', relleno: 0.07, uT, brisa: [16, 0.5, 0] }); own.push(mc, ml);
  const V0 = (k) => tint.setRGB(0.78 + 0.3 * k, 0.86 + 0.2 * k, 0.78), VP = (k) => tint.setRGB(0.86 + 0.34 * k, 0.92 + 0.2 * k, 0.8), VO = (k) => tint.setRGB(1.12 + 0.2 * k, 1.12 + 0.16 * k, 1.5 + 0.25 * k), col = [V0, VP, VP, VO];   // olivo: verde plateado
  const nE = esp.length, czB = cruz(4.6, 2.8, 4.004 / nE, 4.996 / nE), czF = cruz(4.6, 2.8, 5.004 / nE, 5.996 / nE); own.push(czB, czF);
  esp.slice(0, 4).forEach((e, i) => { const cz = cruz(e.w, e.h, (i + 0.004) / nE, (i + 0.996) / nE); own.push(cz); celdas(520, cerca[i], e.geo, mc, 'árboles cerca', col[i], true, 230, cz); mallas(lejos[i], cz, ml, 'árboles lejos', col[i]); });
  const mf = follaje(mapF, sol, { color: [1.1, 1.1, 1.05], key: 'AF', relleno: 0.08, uT, brisa: [16, 0.5, 0.07] }); own.push(mf);
  celdas(520, bajos, esp[4].geo, mc, 'arbustos', VP, true, 120, czB);
  celdas(520, cuelga, colgante(53), mc, 'verde colgante', (k) => tint.setRGB(1.0 + 0.4 * k, 1.05 + 0.25 * k, 0.8), false, 700);
  const F = [[1.0, 0.1, 0.46], [1.05, 0.5, 0.66], [1.1, 0.26, 0.1], [1.1, 0.78, 0.14]]; celdas(520, flor, esp[5].geo, mf, 'adelfas', (k) => tint.setRGB(...F[(k * 3.999) | 0]), true, 120, czF);       // buganvilla, adelfa, coral, retama
  { const m = new Malla(); for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2 + 0.3, d = V(Math.cos(a), 0, Math.sin(a)), id = []; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) id.push(m.v(d.clone().multiplyScalar(s * 0.95).setY(y * 1.05), V(0, 1, 0), s < 0 ? 0.01 : 0.99, y * 0.98 + 0.005, 0.68 + 0.4 * y)); m.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
    const tx = atlasHierba(), mt = follaje(tx, sol, { color: [1.15, 1.1, 0.95], key: 'AH', relleno: 0.04, uT, brisa: [1, 0.14, 0], vertice: (s) => s
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n { float h = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453); vMapUv.x = (vMapUv.x + (h < 0.52 ? 1.0 : h < 0.84 ? 0.0 : h < 0.93 ? 2.0 : 3.0)) * 0.25; }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed *= 1.0 - smoothstep(130.0, 230.0, distance(instanceMatrix[3].xyz, cameraPosition));') });
    own.push(tx, mt); alcance.push([mallas(hierba, m.geo(), mt, 'hierba', (k) => tint.setRGB(0.88 + 0.28 * k, 0.9 + 0.2 * k, 0.85)), 235]); }
  if (pies.length) sombras(pies);
  const n = (L) => L.reduce((s, a) => s + a.length, 0); console.info(`[SRS] ARCADIA: vegetación ${n(cerca)} árboles cerca · ${n(lejos)} lejos (${jardin.length} en las torres) · ${bajos.length + flor.length} arbustos · ${hierba.length} matas · ${cajones} jardineras · ${esp.map((e) => e.geo.index.count / 3).join('/')} triángulos · ${(performance.now() - t0).toFixed(0)} ms`);
  return { update(dt, camera) { uT.value += dt; if (camera) update(camera); } };
}
