// TIPHARES: Venus, sobre el mar de nubes al atardecer. Trazado de archivo (autódromo urbano del sur).
// La pista se despliega sobre una cadena de plataformas flotantes de nácar y oro con jardines;
// en el gran espacio interior del trazado (donde estaría el lago) flota la ciudadela Tiphares: un loto metálico
// de pétalos curvos, con una cúpula de cristal llena de agujas y un tallo de discos que se hunde en las nubes.
import { DECK_SOLID } from './deckprofile.js';
import * as THREE from 'three';
import { reshapeLoop, mx } from './reshape.js';
const MX = mx('tiphares');                      // trazado en espejo (reshape.js)
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Track } from './track.js';
import { QUALITY } from './quality.js';
import { deformGeometry, deckMaterial, guardMaterial, reflectorMaterial, amberGuideMaterial } from './dressing.js';

// Trazado (px del recorte del plano), recta de meta hacia +x
const RAW = [[350, 183], [500, 172], [650, 158], [710, 155], [738, 175], [745, 205], [765, 215], [800, 190], [860, 130], [920, 90], [980, 62], [1020, 58], [1035, 80], [1020, 105], [960, 130], [900, 170], [875, 200], [900, 225], [960, 215], [1100, 170], [1250, 115], [1380, 72], [1450, 75], [1540, 150], [1585, 260], [1560, 370], [1480, 400], [1250, 435], [1000, 470], [800, 495], [700, 500], [670, 490], [640, 510], [580, 505], [450, 420], [300, 300], [180, 200], [95, 125], [100, 105], [130, 108], [230, 150]];
const IDX = { curva1: 5, c2: 11, c3: 16, lago: 20, c5: 24, km: 28, c6: 31, larga: 37 };
const CITADEL_PX = [1150, 300];       // centro del lago
const K = 1.6;                        // ≈ 6,1 km
const CLOUD_Y = -320;                 // techo del mar de nubes

const lerp = (a, b, t) => a + (b - a) * t;
function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz); return lerp(lerp(h2(ix, iz), h2(ix + 1, iz), ux), lerp(h2(ix, iz + 1), h2(ix + 1, iz + 1), ux), uz); }
let _seed = 23;
const rnd = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };

function layout() {
  let cx = 0, cy = 0; for (const [x, y] of RAW) { cx += x; cy += y; } cx /= RAW.length; cy /= RAW.length;
  const toW = ([x, y]) => new THREE.Vector3(MX * (x - cx) * K, 0, (y - cy) * K);
  const P = RAW.map(toW);
  const curve = new THREE.CatmullRomCurve3(P, true, 'centripetal');
  const L = curve.getLength(), N = Math.round(L / 8);
  let S = curve.getSpacedPoints(N).slice(0, N);
  for (let pass = 0; pass < 4; pass++) S = S.map((_, i) => { const a = new THREE.Vector3(); for (let k = -4; k <= 4; k++) a.add(S[(i + k + N) % N]); return a.multiplyScalar(1 / 9); });
  S = reshapeLoop(S, 'tiphares');               // tramos redibujados (reshape.js)
  const cum = [0]; for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + S[i % N].distanceTo(S[i - 1]));
  const total = cum[N];
  const fOf = (p) => { let b = 0, bd = Infinity; S.forEach((q, i) => { const d = q.distanceToSquared(p); if (d < bd) { bd = d; b = i; } }); return cum[b] / total; };
  const corner = {}; for (const [k, i] of Object.entries(IDX)) corner[k] = fOf(P[i]);
  return { S, cum, total, corner, P, citadel: toW(CITADEL_PX) };
}

// Sol bajo, detrás de la ciudadela vista desde la recta de meta
export function tipharesSunDir() { return new THREE.Vector3(0.62 * MX, 0.11, 0.78).normalize(); }

const MAT = () => ({
  pearl: new THREE.MeshStandardMaterial({ color: 0xf2e9df, roughness: 0.22, metalness: 0.55, side: THREE.DoubleSide }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd9a75e, roughness: 0.28, metalness: 1.0, side: THREE.DoubleSide }),
  silver: new THREE.MeshStandardMaterial({ color: 0xdcdcdf, roughness: 0.16, metalness: 1.0, side: THREE.DoubleSide }),
  garden: new THREE.MeshStandardMaterial({ color: 0x5c6a2c, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
  vine: new THREE.MeshStandardMaterial({ color: 0x4a5a24, roughness: 0.95, metalness: 0 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xffeee4, roughness: 0.04, metalness: 0.9, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
  light: new THREE.MeshStandardMaterial({ color: 0x2a1a10, emissive: 0xffd6a0, emissiveIntensity: 2.4, side: THREE.DoubleSide }),
  beam: new THREE.MeshBasicMaterial({ color: 0xfff1dc, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
});

// Mar de nubes: lámina con relieve de fbm, rosada y dorada, que se mueve despacio (cumulus vistos desde arriba).
// El relieve y su pendiente se calculan UNA vez al montar el circuito en una textura que se repite (512², periodo de
// 8 unidades de ruido = 7,3 km) y la lámina solo la lee: antes cada píxel evaluaba 25 octavas de ruido (5 fbm para
// la normal) sobre media pantalla, y era lo que más pesaba en TIPHARES. Mismo dibujo, misma deriva.
const CLOUD_P = 8, CLOUD_N = 512;
function cloudTexture() {
  const N = CLOUD_N, P = CLOUD_P, data = new Uint8Array(N * N * 4);
  const hp = (x, y, p) => { x = ((x % p) + p) % p; y = ((y % p) + p) % p; const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y, p) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return (hp(ix, iy, p) * (1 - fx) + hp(ix + 1, iy, p) * fx) * (1 - fy) + (hp(ix, iy + 1, p) * (1 - fx) + hp(ix + 1, iy + 1, p) * fx) * fy; };
  const H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = i / N * P, y = j / N * P, a = 0, w = 0.5, p = P;
    for (let o = 0; o < 5; o++) { a += vn(x, y, p) * w; x *= 2; y *= 2; p *= 2; w *= 0.5; }
    H[j * N + i] = Math.pow(a, 1.6);
  }
  const d = N / P;                                       // texeles por unidad de ruido
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, h = H[k];
    const gx = (H[j * N + ((i + 1) % N)] - H[j * N + ((i + N - 1) % N)]) * d / 2, gz = (H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i]) * d / 2;
    data[k * 4] = Math.round(Math.min(1, h) * 255); data[k * 4 + 1] = Math.round(Math.max(0, Math.min(1, gx / 8 + 0.5)) * 255);
    data[k * 4 + 2] = Math.round(Math.max(0, Math.min(1, gz / 8 + 0.5)) * 255); data[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function cloudSeaMaterial(uniforms, sun, tex) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime; sh.uniforms.uCloud = { value: tex };
    const hdr = `uniform float uTime; uniform sampler2D uCloud;
      vec2 cq(vec2 xz){ return (xz * 0.0011 + vec2(uTime * 0.004, uTime * 0.0015)) / ${CLOUD_P.toFixed(1)}; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vCW;\n${hdr}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
        float hgt = textureLod(uCloud, cq(wp0.xz), 0.0).r * 260.0;
        transformed.y += hgt; vCW = wp0.xyz + vec3(0.0, hgt, 0.0);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCW;\n${hdr}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 g = (texture2D(uCloud, cq(vCW.xz)).gb - 0.5) * 8.0;        // pendiente (por unidad de ruido)
          vec3 nrm = normalize(vec3(-g.x * 0.52, 1.0, -g.y * 0.52));
          float lit = clamp(dot(nrm, normalize(vec3(${sun.x.toFixed(3)}, ${Math.max(0.25, sun.y).toFixed(3)}, ${sun.z.toFixed(3)}))), 0.0, 1.0);
          float top = smoothstep(${(CLOUD_Y + 20).toFixed(1)}, ${(CLOUD_Y + 240).toFixed(1)}, vCW.y);
          vec3 shade = mix(vec3(0.6, 0.36, 0.28), vec3(1.0, 0.72, 0.46), lit);   // ámbar (antes rosado)
          shade = mix(shade * 0.75, shade, top);
          float l2 = lit * lit, l6 = l2 * l2 * l2;
          shade += vec3(1.0, 0.8, 0.5) * l6 * 0.35 * top;
          diffuseColor.rgb = shade;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * 0.55;
        { // relámpagos dentro del mar de nubes (dic. 2026): celdas de 1,8 km que se encienden de vez en cuando,
          // con doble destello; más fuertes en los valles, como si la tormenta estuviera debajo
          vec2 lq = vCW.xz / 1800.0, lc = floor(lq);
          float hc = fract(sin(dot(lc, vec2(41.3, 289.1))) * 43758.5453);
          float tt = uTime * 0.55 + hc * 17.0, slot = floor(tt), ph = fract(tt);
          float on = step(0.93, fract(sin(dot(lc + slot * 0.173, vec2(12.9898, 78.233))) * 43758.5453));
          vec2 lo = fract(lq) - 0.5 - (vec2(hc, fract(hc * 7.3)) - 0.5) * 0.5;
          float fl = on * (exp(-ph * 14.0) + 0.7 * exp(-abs(ph - 0.12) * 40.0));
          float deep = 1.0 - smoothstep(${(CLOUD_Y + 20).toFixed(1)}, ${(CLOUD_Y + 240).toFixed(1)}, vCW.y);
          totalEmissiveRadiance += vec3(1.0, 0.86, 0.98) * fl * exp(-dot(lo, lo) * 14.0) * (0.35 + 1.4 * deep) * 1.8;
        }`);
  };
  m.customProgramCacheKey = () => 'tipharesClouds3';
  return m;
}

// Banco de nubes calculado una vez (512 × 256): densidad de muchos copos con el borde roído por ruido, y luz por
// autosombra (cuánta nube hay entre cada punto y el sol, arriba a la izquierda). A: densidad, G: luz, B: borde fino.
function cloudBankTexture() {
  const W = 512, H = 256;
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const hs = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return (hs(ix, iy) * (1 - fx) + hs(ix + 1, iy) * fx) * (1 - fy) + (hs(ix, iy + 1) * (1 - fx) + hs(ix + 1, iy + 1) * fx) * fy; };
  const puffs = [];
  for (let i = 0; i < 110; i++) {
    const u = 0.06 + 0.88 * r(), prof = Math.pow(Math.sin(Math.PI * u), 0.9), base = H * 0.86;
    const rad = H * (0.05 + 0.13 * r()) * (0.45 + prof * 0.8);
    const y = base - rad * 0.5 - r() * prof * H * 0.5;
    puffs.push([u * W, Math.min(base - rad * 0.2, y), rad]);
  }
  const D = new Float32Array(W * H);
  for (const [px, py, pr] of puffs) {
    const x0 = Math.max(0, Math.floor(px - pr)), x1 = Math.min(W - 1, Math.ceil(px + pr)), y0 = Math.max(0, Math.floor(py - pr)), y1 = Math.min(H - 1, Math.ceil(py + pr));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = ((x - px) ** 2 + (y - py) ** 2) / (pr * pr); if (q < 1) { const k = y * W + x; D[k] = Math.max(D[k], 1 - q); } }
  }
  const A = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, n = vn(x / 14, y / 14) * 0.6 + vn(x / 5, y / 5) * 0.4;
    const base = Math.min(1, Math.max(0, (H * 0.9 - y) / (H * 0.1))), side = Math.min(1, x / (W * 0.06), (W - x) / (W * 0.06));
    const d = D[k] + (n - 0.5) * 0.5;
    A[k] = Math.min(1, Math.max(0, (d - 0.12) / 0.3)) * base * side;
  }
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; let acc = 0;
    for (let i = 1; i <= 10; i++) { const sx = Math.round(x - i * 4), sy = Math.round(y - i * 3); if (sx < 0 || sy < 0) break; acc += A[sy * W + sx]; }
    const light = Math.exp(-acc * 0.2), a = A[k];
    data[k * 4] = 255; data[k * 4 + 1] = Math.round(light * 255); data[k * 4 + 2] = Math.round(Math.min(1, a * (1 - a) * 4) * 255); data[k * 4 + 3] = Math.round(a * 255);
  }
  // la textura se lee con la fila 0 abajo (uv.y = 0 en la base): se da la vuelta
  const flip = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) flip.set(data.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  const t = new THREE.DataTexture(flip, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const lathe = (pts, segs = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), segs);

// Pétalo curvo: lámina con sección en V que se abre y se curva hacia fuera y arriba (como una hoja de loto metálica)
function petalGeo(len, wid, lift, curl) {
  const NU = 26, NV = 7, pos = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const w = wid * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - 0.15 * u);
    const x = len * u, y = lift * Math.pow(u, 1.8) + curl * Math.sin(u * Math.PI) * 0.2;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV * 2 - 1;
      pos.push(x - Math.abs(v) * w * 0.15 * u, y + Math.abs(v) * w * 0.35, v * w);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Ciudadela Tiphares
function buildCitadel(scale = 1, baseScale = scale) {
  const s = scale, b = Math.min(scale, baseScale), parts = { pearl: [], gold: [], silver: [], garden: [], glass: [], light: [] };
  const add = (k, g) => parts[k].push(g);
  // tallo de discos que se hunde en las nubes (de ancho a estrecho)
  let y = 0;
  for (let i = 0; i < 14; i++) {
    const r = (150 - i * 9.5) * b * (i % 3 === 0 ? 1.12 : 1), t = (6 + (i % 2) * 3) * s;
    add(i % 3 === 0 ? 'gold' : 'pearl', lathe([[0, y - t], [r * 0.92, y - t], [r, y - t * 0.4], [r * 0.97, y], [0, y]]));
    if (i % 3 === 0) add('light', lathe([[r * 1.005, y - t * 0.7], [r * 1.005, y - t * 0.4]]));
    y -= t + (8 + i * 1.5) * s;
  }
  add('silver', lathe([[22 * s, 0], [18 * s, y * 0.6], [6 * s, y - 40 * s], [0, y - 90 * s]], 24));
  // plataforma principal: terrazas con jardín
  add('pearl', lathe([[0, -10 * s], [210 * b, -10 * s], [228 * b, 0], [222 * b, 6 * s], [0, 6 * s]], 72));
  add('gold', lathe([[229 * b, -2 * s], [231 * b, 3 * s]], 72));
  add('garden', lathe([[150 * b, 6.2 * s], [205 * b, 6.2 * s], [200 * b, 9 * s], [160 * b, 10 * s]], 72));
  add('pearl', lathe([[0, 6 * s], [150 * b, 6 * s], [148 * b, 18 * s], [0, 18 * s]], 64));
  add('light', lathe([[150.6 * b, 10 * s], [150.6 * b, 12 * s]], 64));
  add('pearl', lathe([[0, 18 * s], [120 * b, 18 * s], [118 * b, 32 * s], [0, 32 * s]], 64));
  // pétalos: dos coronas, la exterior más larga y abierta
  for (const [n, len, wid, lift, rot0, base] of [[10, 260, 58, 150, 0, 120], [10, 180, 44, 190, Math.PI / 10, 95], [8, 110, 30, 170, 0.2, 70]]) {
    for (let i = 0; i < n; i++) {
      const g = petalGeo(len * s, wid * s, lift * s, 1);
      g.translate(base * b, 24 * s, 0);
      g.rotateY(rot0 + i / n * Math.PI * 2);
      add(i % 2 ? 'silver' : 'pearl', g);
      // nervio dorado
      const rib = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((u) => new THREE.Vector3(base * b + len * s * u, 24 * s + lift * s * Math.pow(u, 1.8) + 2 * s, 0))), 16, 1.6 * s, 6);
      rib.rotateY(rot0 + i / n * Math.PI * 2); add('gold', rib);
    }
  }
  // cúpula de cristal con agujas dentro
  const R = 112 * b;
  // perfil: elipse alta, abierta arriba hacia la aguja
  const dp = []; for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 + i / 28 * Math.PI * 0.94; dp.push([Math.cos(a) * R, 32 * s + R * 1.45 * (Math.sin(a) + 1) * 0.95]); }
  add('glass', lathe(dp, 64));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const c = new THREE.TorusGeometry(R * 0.995, 0.8 * s, 6, 64, Math.PI); c.rotateY(a); c.rotateZ(Math.PI / 2); c.scale(1, 1.38, 1); c.translate(0, 32 * s + R * 1.38, 0); add('gold', c); }
  // agujas góticas
  for (let k = 0; k < 70; k++) {
    const a = rnd() * Math.PI * 2, rr = Math.pow(rnd(), 0.8) * R * 0.85, h = (40 + (1 - rr / R) * 190 + rnd() * 40) * s, w = (3 + rnd() * 6) * s;
    const g = new THREE.ConeGeometry(w, h, 6); g.translate(Math.cos(a) * rr, 32 * s + h / 2, Math.sin(a) * rr); add(k % 4 ? 'pearl' : 'silver', g);
  }
  { const g = new THREE.ConeGeometry(14 * s, 290 * s, 8); g.translate(0, 32 * s + 145 * s, 0); add('silver', g); }
  { const g = new THREE.CylinderGeometry(2.2 * s, 2.2 * s, 260 * s, 8); g.translate(0, 32 * s + R * 2.7 + 130 * s, 0); add('silver', g); }
  const grp = new THREE.Group();
  const M = MAT();
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const g = mergeGeometries(list.map((x) => { x.deleteAttribute('uv'); if (!x.index) x.setIndex([...Array(x.attributes.position.count).keys()]); return x; }), false);
    const m = new THREE.Mesh(g, M[k]); m.castShadow = k !== 'glass' && k !== 'light'; m.receiveShadow = true; if (k === 'glass') m.renderOrder = 2; grp.add(m);
  }
  // haz de luz vertical
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(9 * s, 9 * s, 6000, 16, 1, true), M.beam); beam.position.y = 32 * s + 3000; grp.add(beam);
  const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(26 * s, 26 * s, 6000, 16, 1, true), M.beam.clone()); beam2.material.opacity = 0.08; beam2.position.y = 32 * s + 3000; grp.add(beam2);
  grp.userData.mats = M;
  return grp;
}

// Torre-jardín: aguja con discos escalonados, ramas, enredaderas colgantes (fondo y media distancia)
function towerGeos(s) {
  const P = { pearl: [], gold: [], garden: [], vine: [], light: [] };
  const H = (120 + rnd() * 160) * s;
  P.pearl.push(lathe([[3 * s, -H * 0.6], [7 * s, -H * 0.2], [5 * s, H * 0.6], [1.5 * s, H]], 12));
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const y = -H * 0.35 + i * H * 0.28, r = (30 - i * 5 + rnd() * 10) * s;
    P.pearl.push(lathe([[0, y - 3 * s], [r * 0.6, y - 3.5 * s], [r, y], [r * 0.98, y + 1.6 * s], [0, y + 1.6 * s]], 32));
    P.gold.push(lathe([[r * 1.01, y - 0.2 * s], [r * 1.01, y + 0.8 * s]], 32));
    if (i < 2) P.garden.push(lathe([[r * 0.45, y + 1.7 * s], [r * 0.9, y + 1.7 * s], [r * 0.8, y + 5 * s], [r * 0.5, y + 6 * s]], 24));
    if (i === n - 1) P.light.push(lathe([[r * 0.3, y + 1.8 * s], [r * 0.3, y + 3 * s]], 16));
    for (let k = 0; k < 7; k++) { const a = rnd() * Math.PI * 2, len = (10 + rnd() * 40) * s; const g = new THREE.CylinderGeometry(0.5 * s, 0.25 * s, len, 4); g.translate(Math.cos(a) * r * 0.95, y - len / 2, Math.sin(a) * r * 0.95); P.vine.push(g); }
  }
  return P;
}

export function buildTiphares(def, { world, own, srcMat }) {
  const T0 = performance.now();
  _seed = 23;
  const { S, cum, total, corner, P, citadel } = layout();
  const N = S.length;
  const centroid = S.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / N);
  let rMax = 0; for (const p of S) rMax = Math.max(rMax, Math.hypot(p.x - centroid.x, p.z - centroid.z));

  // ── Cotas: ondulación suave, sube en la curva rápida y en el curvón; baja en la recta del kilómetro ──
  const g = (f, c, w) => { let d = Math.abs(f - c); d = Math.min(d, 1 - d); return Math.exp(-((d * total / w) ** 2)); };
  let y = S.map((_, i) => { const f = cum[i] / total; return 10 + 16 * g(f, corner.c2, 360) + 12 * g(f, corner.c5, 500) - 10 * g(f, corner.km, 600) + 8 * g(f, corner.larga, 300) - 6 * g(f, corner.c3, 200); });
  for (let pass = 0; pass < 4; pass++) y = y.map((_, i) => { let a = 0; for (let k = -4; k <= 4; k++) a += y[(i + k + N) % N]; return a / 9; });
  const ground = () => CLOUD_Y;

  const pts = []; for (let i = 0; i < N; i += 2) pts.push(new THREE.Vector3(S[i].x, y[i], S[i].z));
  const track = new Track(null, { points: pts, inSectorOrder: false, sectors: [0, 0.15, 0.31, 0.48, 0.64, 0.8] });
  const F = track.frame();
  const L = track.length;

  // ── Tablero (nácar y oro) ──
  const M = {
    deck: deckMaterial(srcMat('S6 | UV worn technology', (m) => m.color.setHex(0x8e8682))),
    guard: guardMaterial(srcMat('S6 | Pale mineral track', (m) => m.color.setHex(0xf0e6da))),
    rib: srcMat('S6 | Ash concrete', (m) => m.color.setHex(0xd8cbbd)),
    frame: srcMat('S6 | Charcoal structure', (m) => m.color.setHex(0xe9e0d4)),
    edge: srcMat('S6 | Satin silver edges', (m) => m.color?.setHex(0xd9a75e)),
    gate: srcMat('S6 | Muted cyan checkpoints', (m) => { m.emissive?.setRGB(1.0, 0.8, 0.55); m.emissiveIntensity = 2.0; }),
    buoy: reflectorMaterial(def.paint.buoy), guide: amberGuideMaterial(def.paint.guide),
  };
  Object.values(M).forEach((m) => own.push(m));
  const PM = MAT(); Object.values(PM).forEach((m) => own.push(m));
  const parts = { deck: [], guard: [], buoy: [], guide: [], rib: [], frame: [], edge: [], gate: [] };
  const extra = { pearl: [], gold: [], garden: [], vine: [], light: [], silver: [] };
  const sweepSeg = (s0, s1, step, prof, closed, vScale = 20) => {
    const rows = Math.max(1, Math.round((s1 - s0) / step)), m = prof.length;
    const pos = [], uv = [], idx = [];
    for (let r = 0; r <= rows; r++) {
      const s = s0 + (s1 - s0) * r / rows; track.sample(s, F);
      const wv = track.wAt(s);
      prof.forEach(([x0, h], k) => { const x = x0 * wv; pos.push(F.pos.x + F.right.x * x + F.up.x * h, F.pos.y + F.right.y * x + F.up.y * h, F.pos.z + F.right.z * x + F.up.z * h); uv.push(k / (m - 1), s / vScale); });
    }
    const segs = closed ? m : m - 1;
    for (let r = 0; r < rows; r++) for (let k = 0; k < segs; k++) { const a = r * m + k, b = r * m + (k + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
    return gg;
  };
  const deckProf = DECK_SOLID;   // sección del tablero: deckprofile.js
  const wallL = [[-16.35, -0.05], [-16.35, 1.75], [-16.9, 1.95], [-17.4, 1.75], [-17.4, -0.7]];
  const wallR = wallL.map(([x, h]) => [-x, h]).reverse();
  parts.deck.push(sweepSeg(0, L, 3, deckProf, true, 32));
  parts.guard.push(sweepSeg(0, L, 3, wallL, false), sweepSeg(0, L, 3, wallR, false));
  // quilla: casco de nácar bajo el tablero, con filo dorado y luz cálida
  parts.frame.push(sweepSeg(0, L, 6, [[-15.5, -1.6], [15.5, -1.6], [9, -5.5], [-9, -5.5]], true));
  parts.edge.push(sweepSeg(0, L, 4, [[-17.45, 1.72], [-17.45, 1.98], [-16.3, 1.98]], false), sweepSeg(0, L, 4, [[16.3, 1.98], [17.45, 1.98], [17.45, 1.72]], false));
  extra.light.push(sweepSeg(0, L, 4, [[-12.5, -3.4], [-11.2, -4.2]], false), sweepSeg(0, L, 4, [[11.2, -4.2], [12.5, -3.4]], false));
  const boxAt = (s, x0, h, w, hh, d, list) => {
    track.sample(s, F);
    const x = Math.abs(x0) > 10 ? x0 * track.wAt(s) : x0;
    const bx = new THREE.BoxGeometry(w, hh, d);
    bx.applyMatrix4(new THREE.Matrix4().makeBasis(F.right.clone().negate(), F.up, F.tan));
    bx.translate(F.pos.x + F.right.x * x + F.up.x * h, F.pos.y + F.right.y * x + F.up.y * h, F.pos.z + F.right.z * x + F.up.z * h);
    list.push(bx);
  };
  for (let s = 5; s < L; s += 24) for (const x of [-16.2, 16.2]) boxAt(s, x, 1.0, 0.28, 0.4, 1.3, parts.buoy);
  for (let s = 0; s < L; s += 14) boxAt(s, 0, 0.03, 0.28, 0.06, 3.2, parts.guide);
  // pórticos de sector en arco (oro)
  for (const sc of track.sectors) {
    const s = sc.s + (sc.id === 1 ? 6 : 0); track.sample(s, F);
    const arc = new THREE.TorusGeometry(19.5, 0.9, 8, 40, Math.PI); arc.scale(1, 0.85, 1);
    arc.applyMatrix4(new THREE.Matrix4().makeBasis(F.right.clone().negate(), F.up, F.tan)); arc.translate(F.pos.x, F.pos.y, F.pos.z);
    extra.gold.push(arc);
    boxAt(s, 0, 15.6, 30, 0.3, 1.2, parts.gate);
  }

  // ── Plataformas flotantes bajo la pista: discos de nácar con jardín y enredaderas ──
  const plats = [], hang = [], bush = [];   // follaje: [x, y, z, tamaño, flor]
  for (let s = 40; s < L; s += 150 + rnd() * 90) {
    track.sample(s, F);
    const R = 36 + rnd() * 30, off = (rnd() - 0.5) * 16;
    const c = F.pos.clone().addScaledVector(F.right, off); const top = c.y - 6;
    const depth = 26 + rnd() * 40;
    const prof = [[0, top - depth], [R * 0.25, top - depth * 0.92], [R * 0.55, top - depth * 0.55], [R * 0.82, top - 9], [R, top - 2.5], [R * 1.02, top], [R * 0.97, top + 1.2], [0, top + 1.2]];
    const pg = lathe(prof, 48); pg.translate(c.x, 0, c.z); extra.pearl.push(pg);
    const rg = lathe([[R * 1.025, top - 1.6], [R * 1.025, top - 0.4]], 48); rg.translate(c.x, 0, c.z); extra.gold.push(rg);
    const lg = lathe([[R * 0.86, top - 8.6], [R * 0.86, top - 7.4]], 48); lg.translate(c.x, 0, c.z); extra.light.push(lg);
    // jardín en el anillo exterior que asoma fuera de la pista
    const gg = lathe([[R * 0.62, top + 1.25], [R * 0.95, top + 1.25], [R * 0.9, top + 3.2], [R * 0.7, top + 3.6]], 48); gg.translate(c.x, 0, c.z); extra.garden.push(gg);
    // enredaderas colgando
    // terraformación: cortinas de plantas colgantes desde el borde, matas en el jardín
    for (let k = 0; k < 46; k++) {
      const a = (k + rnd() * 0.6) / 46 * Math.PI * 2, len = 6 + Math.pow(rnd(), 1.4) * 46;
      const rr = R * (0.97 + rnd() * 0.04), x0 = c.x + Math.cos(a) * rr, z0 = c.z + Math.sin(a) * rr;
      const vg = new THREE.CylinderGeometry(0.35, 0.15, len, 4); vg.translate(x0, top - 1 - len / 2, z0); extra.vine.push(vg);
      const step = QUALITY.lite ? 2.0 : 1.1;     // móvil: la mitad de hojas por enredadera
      for (let j = 0; j < len / step; j++) {
        const t = j / (len / step), sway = Math.sin(t * 5 + k) * 1.2;
        hang.push([plats.length, x0 + Math.cos(a) * sway + (rnd() - 0.5) * 1.2, top - 1 - t * len, z0 + Math.sin(a) * sway + (rnd() - 0.5) * 1.2, (1.05 - t * 0.6) * (0.6 + rnd() * 0.6), rnd() < 0.1 ? 1 : 0]);
      }
    }
    for (let k = 0; k < (QUALITY.lite ? 24 : 40); k++) {
      const a = rnd() * Math.PI * 2, rr = R * (0.66 + rnd() * 0.26);
      bush.push([plats.length, c.x + Math.cos(a) * rr, top + 2.6 + rnd(), c.z + Math.sin(a) * rr, 1.6 + rnd() * 2.6, rnd() < 0.15 ? 1 : 0]);
    }
    // aguja inferior
    const ng = lathe([[R * 0.12, top - depth], [R * 0.05, top - depth - 30], [0, top - depth - 42]], 16); ng.translate(c.x, 0, c.z); extra.silver.push(ng);
    plats.push([c, R]);
  }

  const kinds = { deck: 'deck', guard: 'guard', buoy: 'reflector' };
  const norm = (list) => list.map((gg) => { for (const a of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(a)) gg.deleteAttribute(a); if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2)); if (!gg.index) gg.setIndex([...Array(gg.attributes.position.count).keys()]); return gg; });
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    let merged = mergeGeometries(norm(list), false); list.forEach((gg) => gg.dispose());
    if (kinds[k]) merged = deformGeometry(merged, track, kinds[k], false);
    const mesh = new THREE.Mesh(merged, M[k]); mesh.receiveShadow = true; mesh.castShadow = k !== 'deck';
    world.add(mesh);
  }
  const addMerged = (lists, parent, cast = true) => {
    for (const [k, list] of Object.entries(lists)) {
      if (!list.length) continue;
      const mg = mergeGeometries(norm(list), false); list.forEach((gg) => gg.dispose());
      const mesh = new THREE.Mesh(mg, PM[k]); mesh.castShadow = cast && k !== 'light'; mesh.receiveShadow = true; parent.add(mesh); own.push(mg);
    }
  };
  addMerged(extra, world);
  // follaje instanciado: hojas verde oliva y alguna flor rosada o blanca
  {
    const leafGeo = new THREE.OctahedronGeometry(1.12, 0); own.push(leafGeo);   // 8 caras por hoja en vez de 20 (a la velocidad de carrera no se distingue)
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, flatShading: true }); own.push(leafMat);
    const all = [...hang.map((h) => [...h, 1.0]), ...bush.map((b) => [...b, 0.7])];
    // por tandas de 4 plataformas: cada tanda con su esfera envolvente, así la cámara descarta las que no ve
    const chunks = new Map();
    for (const a of all) { const k = Math.floor(a[0] / 4); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(a); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), col = new THREE.Color();
    const greens = [0x4f6a26, 0x5f7a2c, 0x3f5a22, 0x6e7f34, 0x56702a], flowers = [0xf2a6b8, 0xf7e6ec, 0xe98aa6, 0xfff2d8];
    let i0 = 0;
    for (const list of chunks.values()) {
      const im = new THREE.InstancedMesh(leafGeo, leafMat, list.length);
      list.forEach(([, x, yy, z, r, fl, sy], j) => {
        const i = i0 + j;
        q.setFromEuler(e.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28));
        const rs = fl ? r * 0.45 : r;
        m4.compose(sc.set(x, yy, z), q, new THREE.Vector3(rs, rs * sy, rs)); im.setMatrixAt(j, m4);
        im.setColorAt(j, col.setHex(fl ? flowers[i % flowers.length] : greens[i % greens.length]).multiplyScalar(0.85 + rnd() * 0.3));
      });
      i0 += list.length;
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.chunkInst = true;
      world.add(im);
    }
  }

  // ── Ciudadela Tiphares, en el gran hueco interior ──
  // tamaño de la ciudadela según el hueco: su base nunca alcanza la pista (deja 40 m de holgura)
  const tp = []; for (let s = 0; s < L; s += 6) { track.sample(s, F); tp.push([F.pos.x, F.pos.z]); }
  const dAt = (x, z) => { let d = Infinity; for (const [px, pz] of tp) d = Math.min(d, Math.hypot(px - x, pz - z)); return d; };
  let dMin = dAt(citadel.x, citadel.z); const c0 = citadel.clone();
  for (let gx = -500; gx <= 500; gx += 20) for (let gz = -300; gz <= 300; gz += 20) {     // centro con más hueco en el lago
    const x = c0.x + gx, z = c0.z + gz, d = dAt(x, z);
    if (d > dMin) { dMin = d; citadel.x = x; citadel.z = z; }
  }
  const citScale = 1.5, baseScale = Math.min(1.5, (dMin - 40) / 231);
  const cit = buildCitadel(citScale, baseScale);
  cit.position.set(citadel.x, 20, citadel.z);
  world.add(cit);
  cit.traverse((o) => { if (o.isMesh) own.push(o.geometry, o.material); });

  // ── Torres-jardín y islas en media y larga distancia, unidas por cables ──
  const far = { pearl: [], gold: [], garden: [], vine: [], light: [] };
  const trackPts = []; for (let s = 0; s < L; s += 20) { track.sample(s, F); trackPts.push([F.pos.x, F.pos.z]); }
  const clear = (x, z) => { let d = Infinity; for (const [px, pz] of trackPts) d = Math.min(d, (px - x) ** 2 + (pz - z) ** 2); return Math.sqrt(d); };
  const towers = [];
  for (let k = 0, tries = 0; k < 70 && tries < 900; tries++) {
    const a = rnd() * Math.PI * 2, rr = rMax * 0.6 + Math.pow(rnd(), 0.7) * 9000;
    const x = centroid.x + Math.cos(a) * rr, z = centroid.z + Math.sin(a) * rr;
    if (clear(x, z) < 160 || Math.hypot(x - citadel.x, z - citadel.z) < 420) continue;
    const s = 0.8 + rnd() * 1.6 * Math.min(1, rr / 3000);
    const gs = towerGeos(s), yy = -40 + rnd() * 120;
    for (const [kk, list] of Object.entries(gs)) for (const gg of list) { gg.translate(x, yy, z); far[kk].push(gg); }
    towers.push(new THREE.Vector3(x, yy + 40 * s, z)); k++;
  }
  addMerged(far, world, false);
  // cables catenarios entre torres cercanas y hacia la ciudadela
  {
    const pos = [];
    const cat = (a, b, sag) => { let prev = null; for (let i = 0; i <= 24; i++) { const t = i / 24; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; if (prev) pos.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); prev = p; } };
    const cTop = new THREE.Vector3(citadel.x, 10, citadel.z);
    towers.forEach((t, i) => {
      let best = null, bd = Infinity; towers.forEach((u, j) => { if (j === i) return; const d = t.distanceTo(u); if (d < bd) { bd = d; best = u; } });
      if (best && bd < 2200) cat(t, best, bd * 0.12);
      if (t.distanceTo(cTop) < 2600 && rnd() < 0.6) cat(t, cTop.clone().add(new THREE.Vector3((rnd() - 0.5) * 300, 0, (rnd() - 0.5) * 300)), t.distanceTo(cTop) * 0.1);
    });
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const lm = new THREE.LineBasicMaterial({ color: 0x5a4a3a, transparent: true, opacity: 0.55 });
    world.add(new THREE.LineSegments(gg, lm)); own.push(gg, lm);
  }

  // ── Mar de nubes ──
  const uni = { uTime: { value: 0 } };
  const ctex = cloudTexture(); own.push(ctex);
  const cm = cloudSeaMaterial(uni, tipharesSunDir(), ctex); own.push(cm);
  {
    const gg = new THREE.PlaneGeometry(90000, 90000, Math.round(360 * QUALITY.segs), Math.round(360 * QUALITY.segs)); gg.rotateX(-Math.PI / 2); gg.translate(centroid.x, CLOUD_Y, centroid.z);
    const sea = new THREE.Mesh(gg, cm); sea.frustumCulled = false; sea.receiveShadow = false; world.add(sea); own.push(gg);
  }
  // Bancos de nubes (petición de Dear, con el concepto de TIPHARES de «Cortesía del tiempo»): en vez de bolas de nube,
  // planos con textura de cúmulo suave (base plana, cimas redondas) que miran a la cámara girando solo en vertical,
  // con cima dorada al sol y base rosada en sombra. Unos 170 planos: dos triángulos cada uno.
  {
    const tex = cloudBankTexture(); own.push(tex);
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0); own.push(geo);
    const sun = tipharesSunDir();
    const mat = new THREE.ShaderMaterial({
      fog: true, transparent: true, depthWrite: false,
      uniforms: { uMap: { value: tex }, uSun: { value: sun }, ...THREE.UniformsLib.fog },
      vertexShader: /* glsl */`
        #include <common>
        #include <fog_pars_vertex>
        #include <logdepthbuf_pars_vertex>
        uniform vec3 uSun; varying vec2 vUv; varying float vSunSide; varying float vK;
        void main() {
          vec3 c = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float w = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz);
          vec3 toCam = cameraPosition - c; toCam.y = 0.0; toCam = normalize(toCam + vec3(1e-4, 0.0, 0.0));
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 wp = c + right * position.x * w + vec3(0.0, position.y * h, 0.0);
          vUv = uv; vK = fract(sin(dot(c.xz, vec2(12.9898, 78.233))) * 43758.5453);
          vSunSide = dot(normalize(vec3(uSun.x, 0.0, uSun.z)), -toCam) * 0.5 + 0.5;      // 1 = la vemos a contraluz
          vec4 mv = viewMatrix * vec4(wp, 1.0);
          gl_Position = projectionMatrix * mv;
          #include <logdepthbuf_vertex>
          #ifdef USE_FOG
            vFogWorld = wp;
          #endif
        }`,
      fragmentShader: /* glsl */`
        #include <common>
        #include <fog_pars_fragment>
        #include <logdepthbuf_pars_fragment>
        uniform sampler2D uMap; varying vec2 vUv; varying float vSunSide; varying float vK;
        void main() {
          #include <logdepthbuf_fragment>
          vec2 uv = vec2(vK > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y);                          // la mitad, en espejo: menos repetición
          vec4 t = texture2D(uMap, uv);
          if (t.a < 0.02) discard;
          float top = t.g * (0.55 + 0.45 * smoothstep(0.0, 0.9, vUv.y));                // g: luz por autosombra, más arriba más sol
          vec3 shade = mix(vec3(0.66, 0.4, 0.46), vec3(1.15, 0.86, 0.62), top * top * (3.0 - 2.0 * top));
          shade = mix(shade, vec3(1.0, 0.72, 0.5) * 1.15, t.b * vSunSide * 0.6);          // b: borde, que se enciende a contraluz
          gl_FragColor = vec4(shade, t.a * 0.95);
          #include <fog_fragment>
        }`,
    });
    own.push(mat);
    const list = [];
    for (let c = 0, tries = 0; c < (QUALITY.lite ? 90 : 170) && tries < 2500; tries++) {
      const a = rnd() * Math.PI * 2, rr = 900 + Math.pow(rnd(), 0.8) * 14000;
      const cx = centroid.x + Math.cos(a) * rr, cz = centroid.z + Math.sin(a) * rr;
      if (clear(cx, cz) < 420) continue;
      const w = (700 + rnd() * 1500) * (0.7 + rr / 12000), h = w * (0.36 + rnd() * 0.26);
      list.push([cx, CLOUD_Y + 30 + rnd() * 110, cz, w, h]); c++;
    }
    const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4();
    list.forEach(([x, yy, z, w, h], i) => { m4.makeScale(w, h, 1).setPosition(x, yy, z); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.renderOrder = -1; world.add(im);
  }

  const fx = {
    t: 0,
    update(dt) { this.t += dt; uni.uTime.value = this.t; cit.rotation.y += dt * 0.006; cit.position.y = 20 + Math.sin(this.t * 0.15) * 2.5; },
  };

  // Intro: frente a la ciudadela contra el sol, rodeándola, y bajada a la parrilla
  track.sample(0, F); const grid = F.pos.clone();
  const sun = tipharesSunDir(), sunH = new THREE.Vector3(sun.x, 0, sun.z).normalize();
  const cTop = new THREE.Vector3(citadel.x, 240, citadel.z);
  const introKeys = () => [
    [0.0, cTop.clone().addScaledVector(sunH, -2100).setY(330), cTop.clone().setY(260), 40],
    [4.2, cTop.clone().addScaledVector(sunH, -700).add(new THREE.Vector3(-sunH.z, 0, sunH.x).multiplyScalar(-500 * MX)).setY(200), cTop.clone().setY(120), 50],
    [7.4, grid.clone().addScaledVector(sunH, -400).setY(grid.y + 160), grid.clone().setY(grid.y + 10), 56],
    [9.5, grid.clone().addScaledVector(F.tan, -180).setY(grid.y + 55), grid.clone(), 60],
  ];

  let ymin = Infinity, ymax = -Infinity; for (const v of y) { ymin = Math.min(ymin, v); ymax = Math.max(ymax, v); }
  console.info(`[SRS] TIPHARES: ${L.toFixed(0)} m · ciudadela ×${citScale.toFixed(2)} base ×${baseScale.toFixed(2)} (hueco ${dMin.toFixed(0)} m) · cota ${ymin.toFixed(0)}…${ymax.toFixed(0)} m · plataformas ${plats.length} · torres ${towers.length} · ${(performance.now() - T0).toFixed(0)} ms`);
  return { track, ground, tunnel: false, introKeys, fx };
}
