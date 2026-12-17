// SELENE · base minera (dic. 2026, calidad completa; interruptor CIUDAD2 en salas.js). Sustituye a la ciudad de torres por industria lunar,
// a partir de las referencias de Dear: cantera en terrazas, silos con camisa acolchada, depósitos hacia la plataforma de lanzamiento,
// línea de paneles solares con filo de luz, tubos presurizados, perforadoras, flotas de maquinaria y una nave-taller sobre la pista.
// El trazado, la física y el túnel (posición y longitud) son los de siempre: aquí solo cambia lo que rodea a la pista.
//
// Sombras: con el sol a 15° las sombras miden cientos de metros y el mapa de sombras del juego solo cubre 70 m alrededor de la nave.
// Se calcula al construir una textura (4 m por texel) con la altura del plano de sombra en cada punto, la sombra del tablero sobre el
// suelo y los charcos de luz de los focos; la leen el terreno y todas las piezas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceDetail } from './detail.js';
import { lunaSkins, tubo, beam, loft, en, caminante, grua, rotopala, rueda, caracol, rotorCaracol, flota, ciudadela, megaMaterial } from './luna_piezas.js';

const h1 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(h1(i, j), h1(i + 1, j), u), mix(h1(i, j + 1), h1(i + 1, j + 1), u), v); };
const fbm = (x, y, o = 4) => { let a = 0.5, s = 0; for (let k = 0; k < o; k++) { s += a * n2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; } return s; };

const CIUDADELA = new THREE.Vector3(1830, 40, -1560);
const pitWob = (a) => 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5);
const PIT = { x: -365, z: 345, R: 292, steps: 6, depth: 175 };
const TEX_R = 2800, TEX_N = 1400;                                         // textura de luz: ±2.800 m a 4 m

// ── Relieve ──
function makeGround(track, pads) {
  const F = track.frame(), L = track.length, pts = [];
  for (let s = 0; s < L; s += 16) { track.sample(s, F); pts.push([F.pos.x, F.pos.y, F.pos.z, s / L]); }
  // cresta al lado exterior del tramo alto (norte y oeste): la pista corre por la ladera y los paneles van en el borde
  const crest = pts.filter((p) => p[3] > 0.43 && p[3] < 0.68).map(([x, y, z]) => { const r = Math.hypot(x, z) || 1; return [x + x / r * 165, y - 36, z + z / r * 165]; });
  const cell = 64, bins = new Map();
  pts.forEach((p) => { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const k = (Math.floor(p[0] / cell) + i) * 4099 + Math.floor(p[2] / cell) + j; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(p); } });
  const craters = []; for (let k = 0; k < 110; k++) { const a = h1(k, 3) * 6.283, r = 260 + Math.sqrt(h1(k, 5)) * 2900, R = 14 + 120 * h1(k, 7) ** 3; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - PIT.x, z - PIT.z) < PIT.R + R * 2.2) continue; craters.push([x, z, R]); }
  return (x, z) => {
    const r = Math.hypot(x, z), az = Math.atan2(z, x);
    let h = -34 + 16 * fbm(x / 260, z / 260) + 4 * fbm(x / 58 + 9, z / 58);
    // circo de montañas: alto al sur y al oeste (caras al sol), abierto hacia el sol y la Tierra (nordeste)
    const open = sm(1.35, 0.6, Math.abs(Math.atan2(Math.sin(az + 0.72), Math.cos(az + 0.72))));
    const wob = 420 * (fbm(x / 620 + 3, z / 620 + 8) - 0.5), rr = r + wob;
    const ridge = 1 - Math.abs(2 * fbm(x / 540 + 20, z / 540 + 4, 5) - 1);
    const top = mix(330 + 620 * ridge, 70 + 120 * ridge, open);
    const p0 = sm(1330, 2350, rr), cliff = sm(0.22, 0.4, p0) * 0.55 + sm(0.5, 0.95, p0) * 0.45;
    h += top * mix(p0, cliff, 0.75) * (1 - 0.35 * sm(3200, 9000, r)) + 26 * p0 * (fbm(x / 90, z / 90) - 0.5) + 120 * p0 * (0.5 - Math.abs(2 * fbm(x / 210 + 31, z / 210 + 7, 5) - 1));
    // cresta
    let dc = 1e9, yc = 0; if (r < 1700) for (const q of crest) { const d = (q[0] - x) ** 2 + (q[2] - z) ** 2; if (d < dc) { dc = d; yc = q[1]; } }
    if (dc < 1e8) { const d = Math.sqrt(dc) + 90 * (fbm(x / 120 + 5, z / 120) - 0.5), k = sm(330, 95, d); const c = k * 0.35 + sm(0.24, 0.82, k) * 0.65; h = Math.max(h, mix(h, yc + 5 * (fbm(x / 40, z / 40) - 0.5), c)); }
    for (const [cx, cz, R] of craters) { const d2 = (cx - x) ** 2 + (cz - z) ** 2; if (d2 > R * R * 4.4) continue; const d = Math.sqrt(d2) / R; h += d < 1 ? -R * 0.34 * (1 - d * d) + R * 0.1 * d ** 4 : R * 0.1 * Math.exp(-((d - 1) ** 2) / 0.12); }
    // cantera en terrazas
    { const dx = x - PIT.x, dz = z - PIT.z, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) * pitWob(a) / PIT.R;
      if (d < 1.12) { const t = (1 - d) * PIT.steps * 1.18 + 0.14 * Math.sin(a), k = Math.floor(t), f = t - k; const s = Math.max(0, Math.min(PIT.steps, k + sm(0, 0.44, f))); h = mix(h, -24, sm(1.12, 1.0, d)) - (t > 0 ? s / PIT.steps * PIT.depth : 0); } }
    { const P = pads[1], ax = P ? P.x - 588 : 0, az2 = P ? P.z + 770 : 1, t = Math.min(1, Math.max(-0.12, ((x - 588) * ax + (z + 770) * az2) / (ax * ax + az2 * az2))), d = Math.hypot(x - 588 - ax * t, z + 770 - az2 * t); if (d < 250) h = mix(-27 + 2.5 * (fbm(x / 50, z / 50) - 0.5), h, sm(130, 250, d)); }   // avenida de depósitos
    { const d = Math.hypot(CIUDADELA.x - x, CIUDADELA.z - z); if (d < 900) h = mix(CIUDADELA.y - 6 + 8 * (fbm(x / 90, z / 90) - 0.5), h, sm(470, 900, d)); }
    for (const p of pads) { const d = Math.hypot(p.x - x, p.z - z); if (d < 190) h = mix(p.y - 1.5, h, sm(95, 190, d)); }
    // pasillo de la pista: el suelo nunca sube hasta el tablero
    const near = bins.get(Math.floor(x / cell) * 4099 + Math.floor(z / cell));
    if (near) { let cap = 1e9; for (const p of near) { const d = Math.sqrt((p[0] - x) ** 2 + (p[2] - z) ** 2); cap = Math.min(cap, p[1] - 27 + Math.max(0, d - 34) * 0.55 + Math.max(0, d - 110) * 2); } h = Math.min(h, cap); }
    return h;
  };
}

// ── Textura de luz: R = altura del plano de sombra · G = sombra del tablero · B = foco frío · A = luz cálida ──
function bakeLight(ground, stamps, track, sun, cold, warm) {
  const N = TEX_N, C = TEX_R * 2 / N, H = new Float32Array(N * N), G = new Float32Array(N * N), B = new Float32Array(N * N), W = new Float32Array(N * N);
  const coarse = 4, M = N / coarse, hc = new Float32Array((M + 1) ** 2);
  for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) hc[j * (M + 1) + i] = ground(-TEX_R + i * C * coarse, -TEX_R + j * C * coarse);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i / coarse, b = j / coarse, u = Math.floor(a), v = Math.floor(b), fu = a - u, fv = b - v, k = v * (M + 1) + u; H[j * N + i] = mix(mix(hc[k], hc[k + 1], fu), mix(hc[k + M + 1], hc[k + M + 2], fu), fv); }
  const soil = H.slice(), idx = (x, z) => [Math.round((x + TEX_R) / C), Math.round((z + TEX_R) / C)];
  for (const [x, z, r, top] of stamps) { const [ci, cj] = idx(x, z), q = Math.max(1, Math.ceil(r / C)); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { if (i * i + j * j > q * q + 1) continue; const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= N || b >= N) continue; H[b * N + a] = Math.max(H[b * N + a], top); } }
  // barrido en el sentido de la luz: cada celda hereda el plano de sombra de la anterior, que baja con la pendiente del sol
  const hx = Math.hypot(sun.x, sun.z), ux = sun.x / hx, uz = sun.z / hx, tan = sun.y / hx, S = new Float32Array(N * N).fill(-1e3);
  const alongX = Math.abs(ux) >= Math.abs(uz), st = alongX ? Math.sign(ux) : Math.sign(uz), sl = alongX ? uz / Math.abs(ux) : ux / Math.abs(uz), drop = C * Math.hypot(1, sl) * tan;
  for (let a = 1; a < N; a++) { const m = st > 0 ? N - 1 - a : a, up = m + st; for (let b = 0; b < N; b++) { const q = b + sl, q0 = Math.floor(q), f = q - q0; const get = (t) => { if (t < 0 || t >= N) return -1e3; const k = alongX ? t * N + up : up * N + t; return Math.max(S[k], H[k]); }; S[alongX ? b * N + m : m * N + b] = Math.max(-1e3, mix(get(q0), get(q0 + 1), f)) - drop; } }
  const disc = (A, x, z, r, v, pow = 2) => { const [ci, cj] = idx(x, z), q = Math.ceil(r / C); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= N || b >= N) continue; const d = Math.hypot(i, j) * C / r; if (d < 1) A[b * N + a] = Math.max(A[b * N + a], v * (1 - d) ** pow); } };
  const F = track.frame();
  for (let s = 0; s < track.length; s += 4) { track.sample(s, F); let x = F.pos.x, z = F.pos.z, y = F.pos.y - 3; for (let k = 0; k < 4; k++) { const [a, b] = idx(x, z); if (a < 0 || b < 0 || a >= N || b >= N) break; const t = (y - soil[b * N + a]) / sun.y; x = F.pos.x - sun.x * t; z = F.pos.z - sun.z * t; } disc(G, x, z, 24, 1.8, 1); }
  cold.forEach(([x, z, r, v]) => disc(B, x, z, r, v)); warm.forEach(([x, z, r, v]) => disc(W, x, z, r, v));
  const data = new Uint16Array(N * N * 4), h = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < N * N; i++) { data[i * 4] = h(Math.max(-500, S[i])); data[i * 4 + 1] = h(Math.min(1, G[i])); data[i * 4 + 2] = h(B[i]); data[i * 4 + 3] = h(W[i]); }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// La luz del sol pasa por la textura de sombra (terreno y piezas)
function lunarSun(m, uni, sun, soil = false, nave = null, flood = null) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), hx = Math.hypot(sun.x, sun.z);
  m.userData.detailed = true;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r); sh.uniforms.uLun = uni;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 lw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lw = instanceMatrix * lw;
        #endif
        vLn = (modelMatrix * lw).xyz; }`);
    const off = soil ? 0 : 9;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLn; uniform sampler2D uLun; vec4 lunT; float lunS = 1.0;`)
      .replace('void main() {', `void main() {
        { vec2 q = (vLn.xz + vec2(${(sun.x / hx * off).toFixed(2)}, ${(sun.z / hx * off).toFixed(2)})) / ${(TEX_R * 2).toFixed(1)} + 0.5; float ed = step(0.004, min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y)));
          lunT = texture2D(uLun, q) * ed; float sy = mix(-1000.0, lunT.r, ed), w = ${soil ? '2.0 + 0.004 * distance(cameraPosition, vLn)' : '4.0'};
          lunS = smoothstep(-w, w, vLn.y - sy${soil ? ' + 0.6' : ''})${soil ? ' * (1.0 - 0.96 * smoothstep(0.25, 0.75, lunT.g))' : ''}; }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= lunS;'))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (lunT.b * vec3(0.8, 0.95, 1.25) + lunT.a * vec3(1.5, 0.72, 0.28)) * ${soil ? '1.0' : 'smoothstep(60.0, 0.0, abs(vLn.y + 10.0)) * 0.5'};
        ${nave ? `{ vec3 nw = inverseTransformDirection(normal, viewMatrix); float q = 0.18 + 0.82 * pow(max(0.0, dot(nw, normalize(vec3(${nave.map((v) => v.toFixed(3)).join(', ')})))), 1.4); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.62, 0.8, 1.12) * q * 0.5; }` : ''}
        ${flood ? `{ vec3 nw = inverseTransformDirection(normal, viewMatrix), fl = vec3(0.0); ${flood.map(([x, y, z, r, k]) => `{ vec3 d = vec3(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) - vLn; float q = dot(d, d), g = max(0.0, 1.0 - q / ${(r * r).toFixed(1)}); fl += ${k.toFixed(2)} * g * g * max(0.0, dot(nw, d * inversesqrt(q))); }`).join(' ')} totalEmissiveRadiance += diffuseColor.rgb * fl * vec3(0.82, 0.93, 1.12); }` : ''}`);
  };
  m.customProgramCacheKey = () => key() + '|luna' + (soil ? 'S' : '') + (nave ? 'N' + nave.map((v) => v.toFixed(2)) : '') + (flood ? 'F' : '');
  return m;
}

// Regolito: gris claro y frío, cráteres pequeños, coladas verticales en los cantiles, rodadas y surcos de laboreo
function regolith() {
  const m = new THREE.MeshStandardMaterial({ color: 0xb4bac2, roughness: 0.96, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW; varying vec3 vBN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBW = (modelMatrix * vec4(transformed,1.0)).xyz; vBN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vBW; varying vec3 vBN;
        float bh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float bn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(bh(i),bh(i+vec2(1,0)),f.x), mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x), f.y); }
        vec2 bCr(vec2 p, float C, float prob){ vec2 g = floor(p / C); vec2 o = vec2(0.0);
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = g + vec2(float(i), float(j)); float k = bh(c + 3.7); if (k > prob) continue;
            vec2 q = (c + 0.25 + 0.5 * vec2(bh(c + 1.3), bh(c + 8.1))) * C; float R = C * (0.08 + 0.26 * bh(c + 5.5) * bh(c + 5.5)), d = length(p - q) / R; if (d > 2.2) continue;
            float bowl = d < 1.0 ? -(1.0 - d * d) : 0.0, rim = exp(-pow((d - 1.0) / 0.22, 2.0)); o += vec2((bowl * 0.8 + rim * 0.45) * R, bowl * 0.1 + rim * 0.1); }
          return o; }
        float bR(vec2 p){ return 1.0 - abs(2.0 * bn(p) - 1.0); }
        // x: claridad de la roca · y: coladas · z: relieve en metros
        vec4 bRoca(vec2 q, float a1, float a2, float a3){
          q.x += 14.0 * bn(q * 0.013);
          float g = mix(0.5, bR(q * vec2(0.012, 0.007)), a1), m = mix(0.5, bR(q * vec2(0.037, 0.021) + 11.0), a1), f = mix(0.5, bR(q * vec2(0.11, 0.075) + 23.0), a2), k = mix(0.5, bn(q * vec2(0.37, 0.3)), a3);
          float es = mix(0.5, bn(vec2(q.x * 0.004, q.y * 0.055)), a2);
          float l = bR(vec2(q.x * 0.028 + 3.0, q.y * 0.0022)), l2 = bR(vec2(q.x * 0.075 + 9.0, q.y * 0.004));
          float col = (smoothstep(0.88, 0.99, l) * 0.75 * a1 + smoothstep(0.84, 0.98, l2) * 0.6 * a2) * smoothstep(0.3, 0.62, bn(q * vec2(0.006, 0.011) + 41.0));
          return vec4(g * 0.35 + m * 0.3 + f * 0.2 + es * 0.15, min(1.0, col), g * 15.0 + m * 7.5 * a1 + f * 2.8 * a2 + k * 0.8 * a3 + es * 3.0 * a2, 0.0); }`)
      .replace('void main() {', 'void main() {\n  float bBump = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 p = vBW.xz; float up = normalize(vBN).y, dist = distance(cameraPosition, vBW);
          float aa = clamp(1.0 - length(fwidth(p)) / 5.0, 0.0, 1.0), steep = 1.0 - smoothstep(0.62, 0.86, up), flat0 = smoothstep(0.93, 0.985, up);
          float big = bn(p * 0.0021) * 0.6 + bn(p * 0.009) * 0.4, fine = bn(p * 0.11) * 0.5 + bn(p * 0.47) * 0.5;
          vec2 c2 = bCr(p + 91.0, 96.0, 0.5), c3 = bCr(p - 37.0, 21.0, 0.5) * aa;
          vec3 c = diffuseColor.rgb * (0.78 + 0.4 * big) * (0.86 + 0.28 * fine * aa) * (1.0 + (c2.y * clamp(1.4 - length(fwidth(p)) / 14.0, 0.0, 1.0) + c3.y) * (1.0 - steep));
          // cantiles: roca oscura quebrada, estratos y coladas finas de polvo claro
          // (proyección por ejes, no por la tangente: con coordenadas de mundo grandes, girar la normal deshacía el dibujo en moaré)
          vec2 wn = pow(abs(normalize(vBN).xz), vec2(3.0)); wn /= wn.x + wn.y + 1e-4; float fp = length(fwidth(vBW));
          float a1 = clamp(1.4 - fp / 30.0, 0.0, 1.0), a2 = clamp(1.4 - fp / 10.0, 0.0, 1.0), a3 = clamp(1.4 - fp / 3.0, 0.0, 1.0), a96 = clamp(1.4 - fp / 14.0, 0.0, 1.0);
          vec2 rq = vec2(p.y * wn.x + p.x * wn.y, vBW.y); vec4 rA = bRoca(vec2(p.y, vBW.y), a1, a2, a3), rB = bRoca(vec2(p.x, vBW.y) + 57.0, a1, a2, a3);
          vec4 roca = rA * wn.x + rB * wn.y;
          vec3 rc = diffuseColor.rgb * (0.26 + 0.42 * roca.x) * (0.86 + 0.28 * fine * aa); rc = mix(rc, diffuseColor.rgb * 1.05, roca.y * 0.8);
          c = mix(c, rc, steep);
          // surcos de laboreo (franjas paralelas en las explanadas) y rodadas
          float lab = smoothstep(0.6, 0.68, bn(p * 0.0034 + 7.3)) * flat0; float su = dot(p, vec2(0.82, 0.57)) + 6.0 * bn(p * 0.02);
          float surco = sin(su * 0.42) * lab * clamp(1.0 - fwidth(su) * 0.18, 0.0, 1.0);
          float rod = abs(bn(p * 0.011 + 31.0) - 0.5), w = fwidth(rod) + 0.004; float huella = (1.0 - smoothstep(0.004, 0.004 + w, abs(rod - 0.012))) * flat0 * aa;
          c *= (1.0 + 0.1 * surco) * (1.0 - 0.22 * huella);
          diffuseColor.rgb = c; bBump = ((c2.x * 0.5 * a96 + c3.x * 0.8) * 0.24 + fine * 0.55 * aa + surco * 1.3 - huella * 0.35) * (1.0 - steep * 0.5) + steep * roca.z * a1;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sp = -vViewPosition; vec3 dpx = dFdx(sp), dpy = dFdy(sp); float hx = dFdx(bBump), hy = dFdy(bBump); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }`);
  };
  m.customProgramCacheKey = () => 'lunaRegolito';
  return m;
}
// Camisa térmica acolchada: rombos de 4 m con costuras y arrugas
function quilted(color) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQW; varying vec3 vQN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQW = (modelMatrix * vec4(transformed,1.0)).xyz; vQN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vQW; varying vec3 vQN; float qh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float qn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(qh(i),qh(i+vec2(1,0)),f.x), mix(qh(i+vec2(0,1)),qh(i+vec2(1,1)),f.x), f.y); }`)
      .replace('void main() {', 'void main() {\n  float qB = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 w = pow(abs(normalize(vQN)), vec3(4.0)); w /= w.x + w.y + w.z; vec2 p = vQW.zy * w.x + vQW.xz * w.y + vQW.xy * w.z;
          vec2 g = p / 7.0, f = abs(fract(g) - 0.5), fw = fwidth(g); float aa = clamp(1.0 - max(fw.x, fw.y) * 3.0, 0.0, 1.0), seam = smoothstep(0.5, 0.44, max(f.x, f.y));
          float arr = (1.0 - abs(2.0 * qn(p * vec2(0.16, 0.3)) - 1.0)) * 0.65 + (1.0 - abs(2.0 * qn(p * vec2(0.5, 0.8) + 7.0) - 1.0)) * 0.35; qB = (seam * 0.5 + arr * 1.1) * aa;
          diffuseColor.rgb *= mix(0.86, mix(0.55, 1.0, seam) * (0.8 + 0.25 * arr), aa) * (0.92 + 0.14 * qh(floor(g))); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sp = -vViewPosition; vec3 dpx = dFdx(sp), dpy = dFdy(sp); float hx = dFdx(qB), hy = dFdy(qB); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }`);
  };
  m.customProgramCacheKey = () => 'lunaCamisa';
  return m;
}
// Chapa curva: juntas horizontales cada `tall` metros (0 = sin juntas), chorretones y manchas suaves
function skin(color, roughness, metalness, tall) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.6 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vKW; float kh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float kn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(kh(i),kh(i+vec2(1,0)),f.x), mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float fp = length(fwidth(vKW)), a = clamp(1.3 - fp / 1.6, 0.0, 1.0);
          float ch = kn(vec2((vKW.x + vKW.z * 1.31) * 0.55, vKW.y * 0.03)) * 0.5 + kn(vec2((vKW.z - vKW.x * 1.17) * 0.55, vKW.y * 0.03) + 9.0) * 0.5, ma = kn(vKW.xz * 0.05 + vKW.y * 0.037);
          diffuseColor.rgb *= (0.84 + 0.24 * ma) * mix(1.0, 0.8 + 0.4 * ch, a);
          ${tall ? `float g = vKW.y / ${tall.toFixed(1)}, w = fwidth(g), d = 0.5 - abs(fract(g) - 0.5); diffuseColor.rgb *= (1.0 - 0.45 * (1.0 - smoothstep(0.008, 0.008 + w * 1.5, d)) * clamp(1.0 - w * 6.0, 0.0, 1.0)) * (0.9 + 0.2 * kh(vec2(floor(g), 3.0)));` : ''} }`);
  };
  m.customProgramCacheKey = () => 'lunaChapa' + tall;
  return m;
}
// Célula solar: azul noche con retícula fina y tensores en aspa
function solarCell() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0c1a38, roughness: 0.3, metalness: 0.35 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSU = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSU;').replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 g = vSU * vec2(36.0, 72.0), fw = fwidth(g), f = abs(fract(g) - 0.5); float aa = clamp(1.0 - max(fw.x, fw.y) * 1.6, 0.0, 1.0);
          diffuseColor.rgb *= 1.0 + 0.8 * aa * step(0.44, max(f.x, f.y));
          vec2 q = fract(vSU * vec2(2.0, 5.0)), w = fwidth(vSU * vec2(2.0, 5.0)); float asp = min(abs(q.x - q.y), abs(q.x + q.y - 1.0)), ma = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y));
          float t = 1.0 - smoothstep(0.006, 0.006 + max(w.x, w.y) * 1.4, asp), r = 1.0 - smoothstep(0.014, 0.014 + max(w.x, w.y) * 1.4, ma);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.46, 0.52), max(t * 0.6, r)); }`);
  };
  m.customProgramCacheKey = () => 'lunaSolar';
  return m;
}

// ── Piezas ──
// las piezas curvas llevan material liso: el despiece en paneles (por ejes de mundo) se rompe en puntos sobre un cilindro
const LISO = { steel: 'metal', hull: 'tank', drum: 'tambor', steelN: 'metalN', wallN: 'metalN', hullN: 'metalN' };
class Kit {
  constructor() { this.L = {}; this.stamps = []; this.cold = []; this.warm = []; this.lamps = []; this.flood = []; }
  add(role, g) { (this.L[role] ||= []).push(g); return g; }
  box(role, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return this.add(role, g); }
  cyl(role, r0, r1, h, x, y, z, seg = 20, open = false) { role = LISO[role] || role; const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open); this.uv(role, g, r0, h); g.translate(x, y + h / 2, z); return this.add(role, g); }
  uv(role, g, r, h) { if (!/^(armor|collar)/.test(role)) return; const u = g.attributes.uv, c = /^collar/.test(role), a = Math.max(1, Math.round(r * 6.283 / (c ? 22 : 40))), b = c ? 1 : h / 20; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); }
  rod(role, a, b, r, seg = 6, r2 = r) { role = LISO[role] || role; const d = b.clone().sub(a), l = d.length(); if (l < 0.01) return null; const g = new THREE.CylinderGeometry(r2, r, l, seg, 1); this.uv(role, g, r, l); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return this.add(role, g); }
  stamp(x, z, r, top) { this.stamps.push([x, z, r, top]); }
  lamp(x, y, z, k = 1, warm = false) { this.lamps.push([x, y, z, k, warm]); }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildLuna(world, track, own, pads, sunDir, tunnel) {
  const t0 = performance.now(), sun = sunDir.clone().normalize();
  const padP = pads.map((p) => p.pos), ground = makeGround(track, padP), K = new Kit(), uni = { value: null };
  const F = track.frame(), L = track.length, tp = []; for (let s = 0; s < L; s += 14) { track.sample(s, F); tp.push([F.pos.x, F.pos.y, F.pos.z, s]); }
  const clear = (x, z, r, y = 1e9, skipS = null, skipR = 0) => { for (const p of tp) { if (p[1] - 12 > y) continue; if (skipS !== null && Math.abs(track.delta(skipS, p[3])) < skipR) continue; if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < r * r) return false; } return true; };

  // Mástil con proyector: punto frío, halo y charco de luz en el suelo
  const mast = (x, z, h = 34, warm = false) => { const y = ground(x, z); K.rod('steel', V(x, y - 2, z), V(x, y + h, z), 0.7, 6, 0.4); K.box(warm ? 'glowA' : 'glowW', 3, 1.2, 1.2, x, y + h, z); K.lamp(x, y + h, z, 1, warm); (warm ? K.warm : K.cold).push([x, z, warm ? 46 : 62, warm ? 1.2 : 1.1]); };

  // Silo vertical: zócalo de hormigón, tambor con aros, camisa acolchada, andamiaje y filo de luz
  const silo = (x, z, R, H, seed) => {
    const y = ground(x, z) - 4;
    K.box('conc', R * 3, 20, R * 3, x, y + 10, z, 0.3); const b = y + 20;
    K.cyl('drum', R, R, H, x, b, z, 36); K.cyl('white', R * 1.05, R * 1.05, H * 0.26, x, b + H * 0.05, z, 36); K.cyl('frame', R * 1.05, R * 1.05, 4, x, b + H - 3, z, 36); K.cyl('steel', R * 0.96, R * 0.5, 8, x, b + H, z, 36);
    for (let k = 1; k < 9; k++) K.cyl('steel', R * 1.018, R * 1.018, 1.5, x, b + H * (0.31 + 0.075 * k), z, 36, true);
    for (const q of [0.12, 0.2]) K.cyl('steel', R * 1.075, R * 1.075, 1.8, x, b + H * q, z, 36, true);
    const n = 10, rs = R * 1.42;
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + 0.3, c = Math.cos(a), s = Math.sin(a), hh = H * (0.34 + 0.2 * h1(seed, k)); K.rod('steel', V(x + c * rs, y + 18, z + s * rs), V(x + c * rs, b + hh, z + s * rs), 1.1, 5);
      const a2 = (k + 1) / n * 6.283 + 0.3; for (let q = 1; q < 5; q++) { const yy = b + hh * q / 5; K.rod('steel', V(x + c * rs, yy, z + s * rs), V(x + Math.cos(a2) * rs, yy, z + Math.sin(a2) * rs), 0.6, 4); if ((k + q) % 2) K.rod('steel', V(x + c * rs, yy - hh / 5, z + s * rs), V(x + Math.cos(a2) * rs, yy, z + Math.sin(a2) * rs), 0.45, 4); }
      if (h1(seed, k + 20) > 0.45) K.box('glowW', 6, 0.9, 0.9, x + c * (rs - 1), b + hh * 0.6, z + s * (rs - 1), -a + 1.57); if (h1(seed, k + 40) > 0.7) K.box('glowB', 5, 4, 0.8, x + c * (rs + 0.5), b + hh * 0.3, z + s * (rs + 0.5), -a + 1.57); }
    // filo de luz vertical hacia la pista, rótulo azul y antenas
    const ta = Math.atan2(-z, -x); for (const da of [0.75, -0.95]) K.box('glowW', 0.7, H * 0.62, 0.7, x + Math.cos(ta + da) * R * 1.03, b + H * 0.66, z + Math.sin(ta + da) * R * 1.03);
    K.box('glowB', 0.8, 6, 18, x + Math.cos(ta) * R * 1.02, b + H * 0.8, z + Math.sin(ta) * R * 1.02, -ta);
    for (let k = 0; k < 3; k++) K.rod('steel', V(x + (h1(seed, k + 60) - 0.5) * R, b + H, z + (h1(seed, k + 63) - 0.5) * R), V(x + (h1(seed, k + 60) - 0.5) * R, b + H + 26 + 30 * h1(seed, k + 66), z + (h1(seed, k + 63) - 0.5) * R), 0.5, 4, 0.15);
    K.lamp(x + Math.cos(ta) * rs, b + H * 0.4, z + Math.sin(ta) * rs, 0.5); K.cold.push([x + Math.cos(ta) * R * 2, z + Math.sin(ta) * R * 2, 90, 0.9]);
    K.stamp(x, z, R, b + H); K.stamp(x, z, rs, b + H * 0.4);
  };

  // Depósito horizontal: cápsula acolchada sobre cunas, bloque de servicio y pasarela
  const tank = (x, z, R, len, ry, seed) => {
    const y = ground(x, z) - 1, c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + s * u + c * v, z + c * u - s * v];
    const g = new THREE.CapsuleGeometry(R, len, 5, 28); g.scale(1, 1, 1); g.rotateX(Math.PI / 2); g.rotateY(ry); g.translate(x, y + R + 3, z); K.add('tank', g);
    for (const u of [-len * 0.42, 0, len * 0.42]) { const [a, b] = at(u, 0); const t = new THREE.CylinderGeometry(R * 1.02, R * 1.02, 1.6, 28, 1, true); t.rotateX(Math.PI / 2); t.rotateY(ry); t.translate(a, y + R + 3, b); K.add('steel', t); K.box('steel', R * 1.7, R * 0.8, 3, a, y + R * 0.35, b, ry); }
    const [bx, bz] = at(len * 0.1, R * 1.5 * (h1(seed) > 0.5 ? 1 : -1)); K.box('hull', 9, 13, 14, bx, y + 6, bz, ry); K.box('glowW', 9.2, 0.8, 8, bx, y + 10, bz, ry); K.rod('frame', V(bx, y + 10, bz), V(x, y + R + 3, z), 1.2, 8);
    { const [a, b] = at(0, 0); K.box('steel', 5, 0.8, len * 0.8, a, y + R * 2 + 4, b, ry); for (const v of [-2.4, 2.4]) { const p = at(-len * 0.4, v), q = at(len * 0.4, v); K.rod('frame', V(p[0], y + R * 2 + 7, p[1]), V(q[0], y + R * 2 + 7, q[1]), 0.22, 4); } }
    K.stamp(x, z, R * 1.05, y + R * 2 + 2);
  };

  // Torre de proceso: columna negra con escalas, jaula y tuberías
  const refinery = (x, z, H, seed) => {
    const y = ground(x, z) - 3, R = H * 0.16; K.box('conc', R * 4, 8, R * 3.4, x, y + 4, z);
    K.cyl('steel', R, R, H * 0.8, x, y + 8, z, 18); K.cyl('steel', R, R * 0.4, H * 0.09, x, y + 8 + H * 0.8, z, 18); K.cyl('hull', R * 0.5, R * 0.5, H * 0.5, x + R * 1.9, y + 8, z, 14);
    for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) K.rod('steel', V(x + a * R, y + 6, z + b * R), V(x + a * R, y + H, z + b * R), 0.8, 5);
    for (let q = 1; q < 7; q++) { const yy = y + H * q / 6.2; for (const [a, b, c, d] of [[-1.3, -1.3, 1.3, -1.3], [1.3, -1.3, 1.3, 1.3], [1.3, 1.3, -1.3, 1.3], [-1.3, 1.3, -1.3, -1.3]]) { K.rod('steel', V(x + a * R, yy, z + b * R), V(x + c * R, yy, z + d * R), 0.5, 4); if (q % 2) K.rod('steel', V(x + a * R, yy, z + b * R), V(x + c * R, yy + H / 6.2, z + d * R), 0.35, 4); }
      if (h1(seed, q) > 0.4) K.box(h1(seed, q + 9) > 0.75 ? 'glowA' : 'glowW', R * 0.9, 0.8, 0.6, x, yy + 2, z + (q % 2 ? 1.32 : -1.32) * R); }
    K.box('glowW', 0.6, H * 0.5, 0.6, x - R * 1.32, y + H * 0.5, z - R * 1.32); K.lamp(x, y + H + 3, z, 0.5); K.stamp(x, z, R * 1.3, y + H * 0.86); K.cold.push([x, z, R * 5, 0.8]);
  };

  // Perforadora: plataforma sobre cuatro patas, dos torres de celosía y cono de escombro iluminado
  const rig = (x, z, H, ry, seed) => {
    const y = ground(x, z), c = Math.cos(ry), s = Math.sin(ry), P = (u, v) => [x + c * u + s * v, z - s * u + c * v], D = H * 0.22;
    K.box('steel', H * 0.5, 6, H * 0.34, x, y + D, z, ry); K.box('hull', H * 0.18, 12, H * 0.2, ...((p) => [p[0], y + D + 8, p[1]])(P(-H * 0.14, 0)), ry); K.box('steel', H * 0.13, 16, H * 0.16, ...((p) => [p[0], y + D + 10, p[1]])(P(H * 0.16, H * 0.05)), ry);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = P(u * H * 0.22, v * H * 0.14), b = P(u * H * 0.34, v * H * 0.24); K.rod('steel', V(a[0], y + D, a[1]), V(b[0], y + 1, b[1]), 2.2, 8); K.cyl('frame', 5, 4, 2.5, b[0], ground(b[0], b[1]) - 0.5, b[1], 12); }
    for (const [u, k] of [[0, 1], [H * 0.09, 0.74]]) { const w = 3.4, hh = H * k, q = 9; for (const [a, b] of [[-w, -w], [w, -w], [w, w], [-w, w]]) { const p = P(u + a, b); K.rod('steel', V(p[0], y + 4, p[1]), V(p[0], y + hh, p[1]), 0.55, 4); }
      for (let i = 0; i < q; i++) for (const [a, b, e, f] of [[-w, -w, w, -w], [w, w, -w, w], [w, -w, w, w], [-w, w, -w, -w]]) { const p = P(u + a, b), r = P(u + e, f); K.rod('frame', V(p[0], y + D + (hh - D) * i / q, p[1]), V(r[0], y + D + (hh - D) * (i + 1) / q, r[1]), 0.3, 3); }
      const t = P(u, 0); K.box('frame', 9, 3, 9, t[0], y + hh, t[1], ry); K.box('glowW', 0.7, hh * 0.4, 0.7, ...((p) => [p[0], y + hh * 0.72, p[1]])(P(u + w + 0.6, w)), ry); K.lamp(t[0], y + hh + 4, t[1], 0.7); }
    const m = P(0, 0); K.cyl('soil', 20, 1.5, 12, m[0], y - 1, m[1], 18); const e = P(22, 16); K.cyl('soil', 15, 1, 9, e[0], y - 1, e[1], 16); K.warm.push([x, z, 70, 1.7]); const l = P(0, -H * 0.16); K.box('glowA', 8, 1, 1, l[0], y + D - 4, l[1], ry); K.lamp(m[0], y + 9, m[1], 0.7, true);
    K.stamp(x, z, H * 0.2, y + D + 10); K.stamp(x, z, 5, y + H);
  };

  // Tubo por una lista de puntos: casco claro, juntas oscuras, ventanas ámbar y línea de luz; caballetes hasta el suelo
  const tube = (P, R, opts = {}) => {
    if (opts.skin) tubo(K, P, R, opts.skin);
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], d = b.clone().sub(a).normalize(), side = V(-d.z, 0, d.x).normalize().multiplyScalar(opts.face || 1);
      if (!opts.skin) K.rod(opts.role || 'hull', a, b, R, 22); const j = b.clone(); if (!opts.skin) K.rod('steel', j.clone().addScaledVector(d, -2.4), j.clone().addScaledVector(d, 2.4), R * 1.1, 22);
      if (!opts.skin) for (const q of [-1.1, 0, 1.1]) K.rod('frame', j.clone().addScaledVector(d, q * 1.5 - 0.2), j.clone().addScaledVector(d, q * 1.5 + 0.2), R * 1.14, 22);
      const ry = Math.atan2(d.x, d.z), len = a.distanceTo(b), rx = -Math.asin(d.y); const strip = (role, off, up, w, h, l) => { const c = a.clone().lerp(b, 0.5).addScaledVector(side, off); c.y += up; K.box(role, w, h, l, c.x, c.y, c.z, ry, rx); };
      if (opts.windows && !opts.skin && i % 3 !== 1) for (let k = 0; k < 4; k++) { const c = a.clone().lerp(b, (k + 1.2) / 6.4).addScaledVector(side, R * (opts.skin ? 1 : 0.95)); c.y += R * 0.1; K.box('glowA', 0.8, R * 0.34, len / 8.2, c.x, c.y, c.z, ry, rx); }
      if (opts.skin) ; else if (opts.line && i % 3 === 1) strip('glowW', R * 0.92, R * 0.38, 0.8, 0.7, len * 0.66); else if (opts.line) strip('glowW', R * 0.72, R * 0.68, 0.8, 0.5, len * 0.3);
      const gy = ground(b.x, b.z); if (b.y - R - gy > 1.5 && (i % (opts.every || 1) === 0)) { const t = b.y - R * 0.9, sp = 2 + (t - gy) * 0.07; for (const q of [-1, 1]) { K.rod('steel', V(b.x + side.x * q * R * 0.5, t, b.z + side.z * q * R * 0.5), V(b.x + side.x * q * (R * 0.5 + sp), gy - 2, b.z + side.z * q * (R * 0.5 + sp)), 1.3, 6); } const nb = Math.min(6, Math.floor((t - gy) / 22)); for (let q = 1; q <= nb; q++) { const yy = mix(gy, t, q / (nb + 1)), e = R * 0.5 + sp * (1 - q / (nb + 1)); K.rod('steel', V(b.x + side.x * e, yy, b.z + side.z * e), V(b.x - side.x * e, yy, b.z - side.z * e), 0.6, 4); } }
      if (opts.stamp) for (let q = 0; q < len; q += 8) { const c = a.clone().lerp(b, q / len); K.stamp(c.x, c.z, R, c.y + R); } }
  };
  // Paralela a la pista: puntos a distancia lateral fija, solo donde no estorba a otros tramos
  const follow = (s0, s1, step, lat, dy) => { const out = []; for (let s = s0; s <= s1; s += step) { const q = track.wrap(s); track.sample(q, F); const p = F.pos.clone().addScaledVector(F.right.clone().setY(0).normalize(), lat); p.y += dy; out.push(p); } return out; };
  const outer = (s) => { track.sample(track.wrap(s), F); return Math.sign(F.right.x * F.pos.x + F.right.z * F.pos.z) || 1; };

  // ── Composición ──
  // 1) hilera de silos al este de la salida
  for (let k = 0; k < 8; k++) { const x = 862 - 62 * k + 5 * k * k, z = 330 + 118 * k; if (clear(x, z, 100)) silo(x, z, 35 + 4 * h1(k, 2), 225 + 60 * h1(k, 4), k); }
  for (const [x, z] of [[1010, -330], [1035, -160], [1050, 10]]) silo(x, z, 36, 240, x);
  // 2) avenida de depósitos hacia la plataforma central, con el cohete y la Tierra al fondo
  const pad = padP[1] || V(504, -25, -1239), A0 = V(588, 0, -770), dir = pad.clone().sub(A0).setY(0).normalize(), nrm = V(-dir.z, 0, dir.x), ry = Math.atan2(dir.x, dir.z);
  for (let k = 0; k < 6; k++) for (const sd of [-1, 1]) { const p = A0.clone().addScaledVector(dir, k * 62 - 30).addScaledVector(nrm, sd * 84); if (clear(p.x, p.z, 62, ground(p.x, p.z) + 60)) tank(p.x, p.z, 25, 26, ry, k * 2 + sd); }
  for (const o of [-9, -3, 3, 9]) K.rod('frame', V(A0.x + nrm.x * o, ground(A0.x, A0.z) + 5, A0.z + nrm.z * o), V(pad.x - dir.x * 90 + nrm.x * o, pad.y + 4, pad.z - dir.z * 90 + nrm.z * o), 1.7, 8);
  for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) { const p = A0.clone().addScaledVector(dir, k * 78).addScaledVector(nrm, sd * 38); mast(p.x, p.z, 30); }
  for (const [a, b, H] of [[320, 150, 96], [350, -165, 110], [60, 185, 84], [120, -190, 78], [430, 70, 70]]) { const p = A0.clone().addScaledVector(dir, a).addScaledVector(nrm, b); refinery(p.x, p.z, H, a); }
  // 3) torres de servicio en las tres plataformas
  for (const p of padP) { for (const sd of [-1, 1]) { const x = p.x + nrm.x * sd * 34, z = p.z + nrm.z * sd * 34, H = 118; for (const [a, b] of [[-5, -5], [5, -5], [5, 5], [-5, 5]]) K.rod('steel', V(x + a, p.y - 4, z + b), V(x + a, p.y + H, z + b), 0.8, 5); for (let q = 0; q < 10; q++) { const y0 = p.y + H * q / 10, y1 = p.y + H * (q + 1) / 10; for (const [a, b, c, d] of [[-5, -5, 5, -5], [5, 5, -5, 5], [5, -5, 5, 5], [-5, 5, -5, -5]]) { K.rod('frame', V(x + a, y0, z + b), V(x + c, y1, z + d), 0.35, 3); } if (q % 2) K.box('glowB', 10.6, 0.5, 10.6, x, y1, z); }
      K.stamp(x, z, 5, p.y + H * 0.7); K.lamp(x, p.y + H + 3, z, 0.8); } for (let a = 0; a < 6; a++) { const q = a / 6 * 6.283 + 0.4; mast(p.x + Math.cos(q) * 82, p.z + Math.sin(q) * 82, 26); } K.cold.push([p.x, p.z, 120, 1.1]); }
  // 4) tubo de maglev junto a la recta de salida, por fuera
  { const s0 = L * 0.955, s1 = L * 1.075, lat = outer(0) * 66, Q = follow(s0, s1, 27, lat, -3);
    for (const [fin, q] of [[false, s0], [true, s1]]) { track.sample(track.wrap(q), F); const T = F.tan.clone().setY(0).normalize().multiplyScalar(fin ? 1 : -1), O = F.right.clone().setY(0).normalize().multiplyScalar(Math.sign(lat)), e = fin ? Q[Q.length - 1] : Q[0], A = [[34, 12, -9], [68, 40, -42], [92, 72, -90]].map(([t, o, y]) => e.clone().addScaledVector(T, t).addScaledVector(O, o).add(V(0, y, 0))); A[2].y = Math.min(A[2].y, ground(A[2].x, A[2].z) - 6); A.forEach((v) => (fin ? Q.push(v) : Q.unshift(v))); }   // los extremos bajan a enterrarse en el regolito
    tube(Q, 8.5, { windows: true, line: true, every: 2, face: -Math.sign(lat) * 1, stamp: false, skin: { plate: 27, teeth: 20, collar: 3, belt: false, tile: 46, win: -Math.sign(lat) * Math.PI / 2, step: 9, radial: 26 } }); }
  // 5) tubos presurizados por el suelo, entre cantera, plantas y perforadoras
  const onGround = (list, R, step = 24) => { const out = []; for (let i = 0; i < list.length - 1; i++) { const a = V(list[i][0], 0, list[i][1]), b = V(list[i + 1][0], 0, list[i + 1][1]), n = Math.round(a.distanceTo(b) / step); for (let k = i ? 1 : 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); p.y = ground(p.x, p.z) + R + 4; out.push(p); } } for (let k = 0; k < 3; k++) for (let i = 1; i < out.length - 1; i++) out[i].y = Math.max(ground(out[i].x, out[i].z) + R + 2, (out[i - 1].y + out[i].y + out[i + 1].y) / 3); return out; };
  tube(onGround([[-60, 300], [40, 130], [-90, -60], [-60, -330], [150, -470]], 7), 7, { role: 'armor', stamp: true });
  tube(onGround([[-90, -60], [-330, 10], [-430, -260]], 6), 6, { role: 'armor', stamp: true, line: true });
  tube(onGround([[260, 790], [620, 860], [980, 700]], 7), 7, { role: 'armor', stamp: true, line: true });
  // 6) perforadoras, plantas y bloques en la llanura interior
  for (const [x, z, H, a] of [[-120, -180, 190, 1.1], [215, 20, 120, 2.2], [-330, -190, 165, 0.2], [60, -420, 140, 1.7], [-60, 620, 170, 0.9]]) if (clear(x, z, 34, ground(x, z) + H + 10)) rig(x, z, H, a, x);
  const block = (x, z, seed) => { const y = ground(x, z) - 1, a = h1(seed) * 3; K.box('hull', 26, 12, 17, x, y + 6, z, a); K.box('hull', 15, 9, 17, x + Math.cos(a) * 4, y + 16, z - Math.sin(a) * 4, a); K.box('glowW', 18, 0.8, 17.4, x, y + 9, z, a); K.box('glowA', 26.4, 2.2, 5, x, y + 5, z, a); for (let k = 0; k < 2; k++) K.cyl('hull', 5, 5, 21, x + Math.sin(a) * (16 + k * 11), y, z + Math.cos(a) * (16 + k * 11), 16); K.stamp(x, z, 14, y + 18); K.cold.push([x, z, 55, 0.7]); };
  for (const [x, z] of [[-20, 60], [120, -250], [-190, -330], [-470, 40], [110, 360], [300, 820], [560, 760], [760, 560], [840, -640], [900, 150], [-80, 560], [-560, 720], [-250, 760]]) if (clear(x, z, 30, ground(x, z) + 40)) { block(x, z, x * 0.37 + z); mast(x + 30, z + 18, 32); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + 0.2, x = PIT.x + Math.cos(a) * PIT.R * 1.06, z = PIT.z + Math.sin(a) * PIT.R * 1.06; if (clear(x, z, 26)) mast(x, z, 38, k % 5 === 2); }
  for (const [a, r] of [[0.6, 0.42], [2.4, 0.5], [4.2, 0.36], [5.4, 0.62]]) mast(PIT.x + Math.cos(a) * PIT.R * r, PIT.z + Math.sin(a) * PIT.R * r, 26, r < 0.4);

  // 6b) caminantes, grúas de disco, rotopalas, cinta y estación del acantilado (luna_piezas.js)
  const wheels = [], fy = (x, z, ry, sc) => { const c = Math.cos(ry), s = Math.sin(ry), y0 = ground(x, z); return (a, b) => (ground(x + (c * a + s * b) * sc, z + (-s * a + c * b) * sc) - y0) / sc; };
  for (const [x, z, a, sc] of [[-150, 105, 1.25, 1.0], [22, 205, 0.5, 0.95], [420, 850, -2.2, 1.3], [40, -130, 2.3, 1.1], [640, 655, -2.5, 1.2], [-600, -120, 0.9, 0.9]]) if (clear(x, z, 62 * sc, ground(x, z) + 112 * sc)) en(K, V(x, ground(x, z), z), a, sc, () => caminante(K, fy(x, z, a, sc))); else console.info('[SRS] SELENE: caminante sin sitio', x, z);
  for (const [a, sc] of [[-0.75, 1.15], [1.15, 1.25], [2.75, 1.2], [4.1, 1.1]]) { const x = PIT.x + Math.cos(a) * PIT.R * 1.1 / pitWob(a), z = PIT.z + Math.sin(a) * PIT.R * 1.1 / pitWob(a); if (clear(x, z, 60, ground(x, z) + 80)) en(K, V(x, ground(x, z), z), Math.PI - a + 0.35, sc, () => grua(K, 96, 22)); else console.info('[SRS] SELENE: grúa sin sitio', a); }
  for (const [k, a] of [[1, 2.75], [3, 3.0], [6, 2.6]]) { const x = 862 - 62 * k + 5 * k * k, z = 330 + 118 * k, H = 225 + 60 * h1(k, 4); en(K, V(x, ground(x, z) + 16 + H + 6, z), a, 0.82, () => grua(K, 90, 6)); }
  for (const [a, sc] of [[0.42, 1.2], [3.5, 1.3]]) { const x = PIT.x + Math.cos(a) * PIT.R * 1.12 / pitWob(a), z = PIT.z + Math.sin(a) * PIT.R * 1.12 / pitWob(a), y = ground(x, z); if (!clear(x, z, 70, y + 100)) { console.info('[SRS] SELENE: rotopala sin sitio', a); continue; }
    let best = null; for (let q = 0; q < 48; q++) { const b = q / 48 * 6.2832, tx = x + Math.cos(b) * 98 * sc, tz = z - Math.sin(b) * 98 * sc, e = Math.abs((ground(tx, tz) - y) / sc + 1); if (clear(tx, tz, 40, y + 60) && (!best || e < best[0])) best = [e, b, (ground(tx, tz) - y) / sc]; }
    const tip = en(K, V(x, y, z), best[1], sc, () => rotopala(K)); wheels.push([V(98, 17, 0).applyMatrix4(tip), best[1], sc, 'rueda', 0.55]); }
  { // cinta: galería blindada desde el fondo de la cantera hasta la tolva
    const A = V(-340, 0, 372), B = V(-178, 0, 520); A.y = ground(A.x, A.z) + 9; B.y = ground(B.x, B.z) + 74; const d = B.clone().sub(A); K.add('armor', beam(A, B, 9, 7, 9, 7, 30)); for (const o of [-4.8, 4.8]) { const s = V(-d.z, 0, d.x).normalize().multiplyScalar(o); for (let q = 0; q < 12; q++) K.rod(q % 4 === 1 ? 'glowA' : 'glowW', A.clone().lerp(B, (q + 0.2) / 12).add(s), A.clone().lerp(B, (q + 0.7) / 12).add(s), 0.35, 4); }
    for (let q = 1; q < 7; q++) { const c = A.clone().lerp(B, q / 7), gy = ground(c.x, c.z), s = V(-d.z, 0, d.x).normalize(); if (c.y - gy < 8) continue; for (const o of [-1, 1]) K.rod('steel', c.clone().addScaledVector(s, o * 4).setY(c.y - 3), V(c.x + s.x * o * (5 + (c.y - gy) * 0.08), gy - 2, c.z + s.z * o * (5 + (c.y - gy) * 0.08)), 1.1, 6); K.stamp(c.x, c.z, 5, c.y); }
    en(K, V(B.x, ground(B.x, B.z), B.z), Math.atan2(d.x, d.z), 1, () => { const sq = (y, w, l) => [[w, -l], [-w, -l], [-w, l], [w, l]].map(([x, z]) => V(x, y, z + 12)); K.add('armor', loft([sq(34, 5, 5), sq(52, 15, 17), sq(84, 15, 17), sq(92, 10, 12)])); for (const [x, z] of [[-13, -15], [13, -15], [13, 15], [-13, 15]]) { K.rod('steel', V(x, 54, z + 12), V(x * 1.25, -3, z * 1.25 + 12), 1.8, 7); K.rod('frame', V(x, 50, z + 12), V(-x * 1.1, 20, z * 1.1 + 12), 0.6, 4); K.rod('frame', V(x * 1.1, 24, z * 1.1 + 12), V(-x * 1.2, -2, z * 1.2 + 12), 0.6, 4); } K.cyl('collar', 5.6, 5.6, 4, 0, 30, 12, 16); K.cyl('soil', 22, 1.5, 15, 0, -1, 12, 18); K.box('glowA', 30.6, 2, 12, 0, 66, 12); K.lamp(0, 95, 12, 0.8); K.lamp(0, 28, 12, 0.6, true); K.warm.push([0, 12, 50, 1.4]); K.stamp(0, 12, 14, 88); });
  }
  const cara = V(-556, 78, 208); en(K, cara, 1.03, 1, () => caracol(K)); wheels.push([V(0, 0, 18.6).applyAxisAngle(V(0, 1, 0), 1.03).add(cara), 1.03, 1, 'rotor', 0.5]);
  { // conductos por la pared norte: siguen el cantil a media altura, a la izquierda de la subida
    const path = [[-690, -232], [-684, -317], [-674, -380], [-640, -475], [-554, -582], [-423, -630], [-294, -634], [-203, -593], [-142, -551]];
    for (const [y, R, o] of [[140, 11, { tile: 46, plate: 31, teeth: 22, collar: 2, beltA: 2.6 }], [113, 6.5, { tile: 34, plate: 22, teeth: 16, radial: 20, belt: false, collar: 3 }], [126, 3, { tile: 24, plate: 18, teeth: 0, radial: 12, belt: false, collar: 4 }]]) {
      const Q = path.map(([x, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz); nx /= l; nz /= l; let t = -60; while (t < 120 && !(ground(x + nx * t, z + nz * t) < y - R - 3 && ground(x + nx * (t + R), z + nz * (t + R)) < y - R && ground(x + nx * (t + R * 2), z + nz * (t + R * 2)) < y - R)) t += 3; return V(x + nx * (t + R * 0.4), y + 5 * Math.sin(i * 1.7), z + nz * (t + R * 0.4)); });
      for (let q = 0; q < 2; q++) for (let i = 1; i < Q.length - 1; i++) { const m = Q[i - 1].clone().add(Q[i + 1]).multiplyScalar(0.5); if (ground(mix(Q[i].x, m.x, 0.3), mix(Q[i].z, m.z, 0.3)) < y - R) Q[i].lerp(m, 0.3); }
      const tb = tubo(K, Q, R, o); if (R > 5) for (let s = 24; s < tb.L; s += 62) { const { p, t } = tb.at(s), n = V(-t.z, 0, t.x).normalize(); let sg = ground(p.x + n.x * 30, p.z + n.z * 30) > ground(p.x - n.x * 30, p.z - n.z * 30) ? 1 : -1; K.add('steel', beam(p.clone().add(V(0, -R * 0.8, 0)).addScaledVector(n, -sg * R * 0.7), p.clone().add(V(0, -R * 1.7, 0)).addScaledVector(n, sg * (R + 26)), R * 0.5, R * 0.4, R * 0.8, R * 0.8)); if (R > 9) { K.lamp(p.x - n.x * sg * R * 1.2, p.y + R * 0.9, p.z - n.z * sg * R * 1.2, 0.5); } }
    }
  }
  en(K, CIUDADELA, 0.5, 1, () => ciudadela(K));

  // 7) línea de paneles solares sobre la cresta, de canto a la pista, con el filo superior encendido
  const solar = [];
  for (let s = L * 0.425; s < L * 0.695; s += 40) { const q = track.wrap(s); track.sample(q, F); const r = Math.hypot(F.pos.x, F.pos.z), x = F.pos.x + F.pos.x / r * 128, z = F.pos.z + F.pos.z / r * 128; if (!clear(x, z, 74)) continue; solar.push([x, z, Math.atan2(F.tan.x, F.tan.z) + 0.5, 1]); }
  for (let k = 0; k < 26; k++) { const t = k / 25, x = mix(-420, 700, t), z = 1010 + 70 * Math.sin(t * 5); solar.push([x, z, 1.1 + 0.5 * Math.sin(t * 4), 0.95]); }
  {
    const W = 36, H = 66, B = 17, geo = { solar: [], frame: [], glow: [] };
    { const g = new THREE.PlaneGeometry(W, H); g.translate(0, B + H / 2, 0.75); geo.solar.push(g); const g2 = new THREE.PlaneGeometry(W, H); g2.rotateY(Math.PI); g2.translate(0, B + H / 2, -0.75); geo.solar.push(g2); }
    const bx = (l, w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); l.push(g); };
    for (const x of [-W / 2, W / 2]) bx(geo.frame, 1.3, H + 1, 2.4, x, B + H / 2, 0); bx(geo.frame, W, 1.3, 2.4, 0, B, 0); bx(geo.frame, 5, B + 4, 5, 0, B / 2 - 3, 0);
    for (const [x, rz] of [[-9, 0.75], [9, -0.75]]) bx(geo.frame, 1.1, 22, 1.1, x, B * 0.48, 0, -rz); for (const x of [-15, 15]) bx(geo.frame, 1, B + 4, 1, x * 0.45, B / 2 - 3, 5);
    bx(geo.glow, W + 1.6, 0.9, 1.6, 0, B + H + 0.6, 0); bx(geo.glow, 0.8, H * 0.98, 1.0, -W / 2 - 0.9, B + H / 2, 0.8);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0); K.inst = [];
    for (const [k, l] of Object.entries(geo)) { const g = mergeGeometries(l, false); own.push(g); K.inst.push([g, { solar: 'solar', frame: 'frame', glow: 'glowW' }[k], solar.map(([x, z, a, s]) => { m4.compose(V(x, ground(x, z) - 2, z), q.setFromAxisAngle(up, a), V(s, s, s)); return m4.clone(); }), true]); }
    solar.forEach(([x, z, a, s]) => { const y = ground(x, z); for (let u = -16; u <= 16; u += 4) K.stamp(x + Math.cos(a) * u, z - Math.sin(a) * u, 2, y + 80 * s); });
  }

  // 8) maquinaria: volquetes, excavadoras y autómatas, en filas y repartidos por la cantera
  {
    const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
    const bx = (w, h, d, x, y, z, c, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return paint(g, c); };
    const A = [0.42, 0.44, 0.47], Dk = [0.13, 0.14, 0.16], { truck, digger } = flota(own, mergeGeometries);
    const bot = mergeGeometries([bx(3, 3.4, 2.6, 0, 4, 0, A), bx(0.7, 3, 0.7, -1, 1.4, 0, Dk), bx(0.7, 3, 0.7, 1, 1.4, 0, Dk)], false);
    own.push(bot);
    const T = [], E = [], R = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
    const put = (l, x, z, a, s = 1.25) => { const y = ground(x, z); m4.compose(V(x, y, z), q.setFromAxisAngle(up, a), V(s, s, s)); l.push(m4.clone()); if (l !== R) { K.stamp(x, z, 5, y + 11); if (h1(x, z) > 0.45) K.lamp(x + Math.sin(a) * 12, y + 6, z + Math.cos(a) * 12, 0.32, h1(z, x) > 0.8); } };
    for (let k = 0; k < 74; k++) { const a = h1(k, 11) * 6.283, t = Math.floor(h1(k, 12) * 6), r = PIT.R * (0.9 - t * 0.142), x = PIT.x + Math.cos(a) * r, z = PIT.z + Math.sin(a) * r; put(k % 4 === 0 ? E : T, x, z, -a + (h1(k, 13) > 0.5 ? 0 : Math.PI), 1.15); }
    for (const [cx, cz, nx, nz, a] of [[110, 445, 5, 4, 0.5], [700, 760, 7, 4, -0.2], [20, -230, 4, 3, 1.2], [880, -330, 3, 6, 0.1], [-560, 60, 3, 3, 0.9], [150, 900, 6, 3, 0.3]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u = (i - nx / 2) * 24 + 5 * h1(i, cx + j), v = (j - nz / 2) * 36 + 8 * h1(j, cz + i), x = cx + Math.cos(a) * u + Math.sin(a) * v, z = cz - Math.sin(a) * u + Math.cos(a) * v; if (h1(i + cx, j) > 0.14 && clear(x, z, 24, ground(x, z) + 20)) put((i + j) % 3 === 0 ? E : T, x, z, a + (h1(i, j + cx) - 0.5) * 0.5); }
    for (let k = 0; k < 90; k++) { const a = h1(k, 31) * 6.283, r = 120 + 900 * Math.sqrt(h1(k, 32)), x = Math.cos(a) * r, z = Math.sin(a) * r; put(R, x, z, a * 3, 1); }
    K.inst.push([truck, 'paint', T, false], [digger, 'paint', E, false], [bot, 'paint', R, false]);
    console.info(`[SRS] SELENE base: ${T.length} volquetes, ${E.length} excavadoras, ${solar.length} paneles`);
  }

  // 9) bloques sueltos de roca
  {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.7 + 0.5 * h1(Math.round(v.x * 50), Math.round(v.y * 50) + Math.round(v.z * 50) * 3.1); p.setXYZ(i, v.x * k * 1.2, v.y * k * 0.8, v.z * k); } g.computeVertexNormals(); own.push(g);
    const R = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let k = 0; k < 520; k++) { const a = h1(k, 51) * 6.283, r = 150 + 1500 * h1(k, 52), x = Math.cos(a) * r, z = Math.sin(a) * r, s = 1.2 + 13 * h1(k, 53) ** 5; if (Math.hypot(x - PIT.x, z - PIT.z) < PIT.R) continue; m4.compose(V(x, ground(x, z) + s * 0.1, z), q.setFromEuler(new THREE.Euler(k, k * 2, k * 3)), V(s, s, s)); R.push(m4.clone()); } K.inst.push([g, 'soil', R, false]);
  }

  // 10) nave-taller sobre la pista, donde estaba el túnel: lado cerrado con columnas, fuelles y mazos de cable; lado abierto a la llanura
  let naveDir = [0, 1, 0];
  if (tunnel) {
    const K0 = K;
    const bay = 25, n = Math.round(tunnel.len / bay), sd = 1, RN = { white: 'whiteN', wall: 'wallN', cable: 'cableN', steel: 'steelN', conc: 'concN', hull: 'hullN', armor: 'armorN', collar: 'collarN', metal: 'metalN', steelT: 'metalN' };
    for (let k = 0; k <= n; k++) {
      const s = track.wrap(tunnel.s + k * bay); track.sample(s, F); const T = F.tan.clone().setY(0).normalize(), X = V(-T.z, 0, T.x).multiplyScalar(Math.sign(V(-T.z, 0, T.x).dot(F.right)) * sd), a = Math.atan2(X.x, X.z) - Math.PI / 2, K = { box: (r, ...q) => K0.box(RN[r] || r, ...q), cyl: (r, ...q) => K0.cyl(RN[r] || r, ...q), rod: (r, ...q) => K0.rod(RN[r] || r, ...q), add: (r, g) => K0.add(RN[r] || r, g), warm: K0.warm, lamp: (...q) => K0.lamp(...q) }, B = F.pos.clone(), nd = (naveDir = [-X.x, 0.5, -X.z]), P = (x, y, t = 0) => B.clone().addScaledVector(X, x).addScaledVector(T, t).setY(B.y + y);
      const bx = (role, w, h, d, x, y, t = 0, rz = 0) => { const p = P(x, y, t); return K.box(role, w, h, d, p.x, p.y, p.z, a, 0, rz); }, gy = ground(B.x + X.x * 40, B.z + X.z * 40) - 4, skirt = Math.max(8, B.y - gy);
      if (k < n) { // tramo entre ejes
        bx('conc', 44, 3, bay + 0.6, 41, -2.4, bay / 2); bx('conc', 2.5, skirt, bay + 0.6, 62, -skirt / 2, bay / 2); bx('conc', 2.5, skirt, bay + 0.6, 20.5, -skirt / 2 - 1, bay / 2);
        bx('wall', 2, 70, bay + 0.6, 63, 33, bay / 2); bx('steel', 44, 1.4, bay * 0.74, 42, 66, bay / 2, -0.05); bx('steel', 22, 1.4, bay * 0.5, 9, 68, bay / 2, -0.05);
        bx('frame', 1.1, 1.1, bay, 24.4, 15, bay / 2); for (const h of [17, 18.4]) bx('frame', 0.2, 0.2, bay, 24.2, h, bay / 2); bx('steel', 7, 0.6, bay, 28, 14.4, bay / 2); bx('glowW', 0.3, 0.3, bay * 0.8, 24.5, 14, bay / 2);
        bx('glowW', 0.5, 0.35, bay, 20.2, -0.7, bay / 2); for (let q = 0; q < 3; q++) bx('steel', 4.2, 3.6, 5.4, 23.6, 1, 4 + q * 7.4);
        // máquina: tambor con boca ámbar, fuelle blanco y mazo de cable
        const c = P(46, -1, bay / 2); K.cyl('steel', 7.5, 7, 12, c.x, c.y, c.z, 20); K.cyl('frame', 7.8, 7.8, 1.2, c.x, c.y + 9, c.z, 20, true); bx('glowA', 0.8, 2.6, 7, 38.3, 5, bay / 2); K.warm.push([c.x, c.z, 26, 0.8]);
        const arch = (role, R, r, t, seg) => { const g = new THREE.TorusGeometry(R, r, 9, seg, Math.PI); g.scale(0.82, 1.55, 1); g.rotateY(a); const p = P(50, 10, t); g.translate(p.x, p.y, p.z); K.add(role, g); }; arch('cable', 9.5, 2.7, bay * 0.28, 16);
        tubo(K, [P(59, -3, bay * 0.7), P(59, 14, bay * 0.72), P(56, 26, bay * 0.72), P(48, 31, bay * 0.72), P(40, 25, bay * 0.72), P(37.5, 12, bay * 0.72), P(37.5, -3, bay * 0.7)], 4.3, { plate: 12.5, teeth: 12, radial: 18, tile: 26, collar: 2, beltA: 0, ref: T, step: 2.6 });
      }
      if (k === n) { const Q = []; for (let q = -1; q <= n + 1; q++) { track.sample(track.wrap(tunnel.s + q * bay), F); const T2 = F.tan.clone().setY(0).normalize(), X2 = V(-T2.z, 0, T2.x).multiplyScalar(Math.sign(V(-T2.z, 0, T2.x).dot(F.right)) * sd); Q.push(F.pos.clone().addScaledVector(X2, 47).setY(F.pos.y + 47)); } tubo(K, Q, 5.2, { plate: 25, teeth: 14, radial: 20, tile: 30, collar: 2, beltA: 2.2, step: 12 }); track.sample(s, F); }
      // eje: columnas con filo de luz, cercha y aleta del lado abierto
      for (const x of k % 3 === 0 ? [33, 56] : [56]) { const c = P(x, -2); K.cyl('wall', 2.9, 2.9, 70, c.x, c.y, c.z, 16); } if (k % 3 === 0) bx('glowW', 0.35, 62, 0.35, 30, 31, 0.6); if (k % 2) bx('glowW', 0.35, 50, 0.35, 53, 40, 0.6);
      bx('steel', 96, 2.4, 2.2, 15, 71, 0); bx('steel', 96, 1.6, 1.6, 15, 63.5, 0); for (let q = 0; q < 8; q++) { const u = -30 + q * 11.8; K.rod('steel', P(u, 63.5), P(u + 5.9, 71), 0.6, 5); K.rod('steel', P(u + 5.9, 71), P(u + 11.8, 63.5), 0.6, 5); }
      K.rod('steel', P(33, 48), P(16, 64), 1.1, 6); K.rod('steel', P(56, 44), P(34, 64), 1.1, 6);
      if (k % 2 === 0) { bx('steel', 3.2, 40, 5, -32, 52, 0, 0.1); bx('hull', 0.6, 40, 5.2, -30.2, 52, 0, 0.1); bx('glowW', 0.35, 36, 0.35, -30, 52, 2.8, 0.1); const f = P(-31, 34), e = P(-28, 0), g0 = ground(e.x, e.z) - 3; K.rod('steel', f, V(e.x, g0, e.z), 1.6, 8, 1.6); }
      if (k === 0 || k === n) for (const x of [-33, 64]) { bx('steel', 5, 88, 6, x, 30, 0); bx('glowW', 0.5, 70, 0.5, x + (x < 0 ? 2.8 : -2.8), 34, k ? 3.2 : -3.2); }
      if (k % 3 === 1) { const p = P(30, 60); K.lamp(p.x, p.y, p.z, 0.8); }
    }
  }

  // ── Terreno: rejilla cercana de 16 m, cantera de 5,3 m, entorno de 80 m y horizonte de 400 m ──
  const soilMat = lunarSun(regolith(), uni, sun, true); own.push(soilMat);
  const grid = (x0, z0, nx, nz, c, skip = null, drop = null, edge = 0) => {
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), idx = [], H = (i, j) => { const x = x0 + i * c, z = z0 + j * c; if (edge && (i === 0 || j === 0 || i === nx || j === nz)) { const onX = j === 0 || j === nz, t = (onX ? i : j) / edge, a = Math.floor(t), f = t - a; const at = (q) => onX ? ground(x0 + q * edge * c, z) : ground(x, z0 + q * edge * c); return mix(at(a), at(Math.min(a + 1, (onX ? nx : nz) / edge)), f); } return ground(x, z) - (drop ? drop(x, z) : 0); };
    const hueco = (i, j) => { if (!drop || !skip) return false; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) if (!skip(x0 + (i + a) * c, z0 + (j + b) * c)) return false; return true; };   // lejos del borde del hueco nadie usa esa altura
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) pos.set([x0 + i * c, hueco(i, j) ? 0 : H(i, j), z0 + j * c], (j * (nx + 1) + i) * 3);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (skip && skip(x0 + (i + 0.5) * c, z0 + (j + 0.5) * c)) continue; const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if ((i + j) % 2) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    // normales por diferencias del propio relieve (sin costura entre rejillas)
    // (dentro, con las alturas ya calculadas; en el borde, preguntando al relieve: cinco veces menos trabajo al cargar)
    const N = new Float32Array(pos.length), v = V(0, 0, 0), W = nx + 1, at = (i, j) => (i < 0 || j < 0 || i > nx || j > nz ? ground(x0 + i * c, z0 + j * c) : pos[(j * W + i) * 3 + 1]);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { if (i === 0 || j === 0 || i === nx || j === nz || drop) { if (drop && skip && skip(x0 + i * c, z0 + j * c) && skip(x0 + (i + 1) * c, z0 + (j + 1) * c) && skip(x0 + (i - 1) * c, z0 + (j - 1) * c)) { N[(j * W + i) * 3 + 1] = 1; continue; } }
      const D = drop ? (a, b2) => (a < 0 || b2 < 0 || a > nx || b2 > nz ? ground(x0 + a * c, z0 + b2 * c) : pos[(b2 * W + a) * 3 + 1] + drop(x0 + a * c, z0 + b2 * c)) : at;
      v.set(D(i - 1, j) - D(i + 1, j), 2 * c, D(i, j - 1) - D(i, j + 1)).normalize(); N.set([v.x, v.y, v.z], (j * W + i) * 3); }
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere(); own.push(g);
    const m = new THREE.Mesh(g, soilMat); m.receiveShadow = true; m.name = 'SELENE | regolito'; world.add(m); return m;
  };
  const IN = 1760, inIn = (x, z) => Math.abs(x) < IN && Math.abs(z) < IN;
  const inPit = (x, z) => { const dx = x - PIT.x, dz = z - PIT.z; return Math.hypot(dx, dz) * pitWob(Math.atan2(dz, dx)) / PIT.R < 0.985; };
  const tg = performance.now();
  grid(-IN, -IN, 220, 220, 16, inPit);
  { // cantera: malla polar con los anillos sobre los cantos de las terrazas (en rejilla cuadrada los cantos salían en diente de sierra)
    const NA = 256, T = [-1.35, -1.1, -0.8, -0.45, -0.2]; for (let k = 0; k < 7; k++) T.push(...[0, 0.1, 0.22, 0.34, 0.44, 0.72].map((q) => k + q)); const NR = T.length;
    const pos = [], nor = [], idx = [], v = V(0, 0, 0), e = 3;
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const a = j / NA * 6.28318531, d = i === NR ? 0 : Math.max(0.004, 1 - (T[i] - 0.14 * Math.sin(a)) / (PIT.steps * 1.18)), r = d * PIT.R / pitWob(a), x = PIT.x + Math.cos(a) * r, z = PIT.z + Math.sin(a) * r;
      pos.push(x, ground(x, z) - (i === 0 ? 4 : 0), z); v.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize(); nor.push(v.x, v.y, v.z); }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); own.push(g);
    { const p = g.attributes.position, A = V(0, 0, 0).fromBufferAttribute(p, idx[0]), B = V(0, 0, 0).fromBufferAttribute(p, idx[1]), C = V(0, 0, 0).fromBufferAttribute(p, idx[2]); if (B.sub(A).cross(C.sub(A)).y < 0) for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; } g.setIndex(idx); }
    const m = new THREE.Mesh(g, soilMat); m.receiveShadow = true; m.name = 'SELENE | cantera'; world.add(m);
  }
  grid(-2880, -2880, 180, 180, 32, (x, z) => Math.abs(x) < IN - 32 && Math.abs(z) < IN - 32, (x, z) => (inIn(x, z) ? 8 : 0));
  grid(-4000, -4000, 100, 100, 80, (x, z) => Math.abs(x) < 2800 && Math.abs(z) < 2800, (x, z) => (Math.abs(x) < 2880 && Math.abs(z) < 2880 ? 16 : 0)); grid(-14000, -14000, 70, 70, 400, (x, z) => Math.abs(x) < 3500 && Math.abs(z) < 3500, (x, z) => (Math.abs(x) < 4000 && Math.abs(z) < 4000 ? 40 : 0));

  // ── Materiales y mallas ──
  const std = (color, roughness, metalness, d) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.6 }); if (d) surfaceDetail(m, d); return m; }, glow = (c, e, k) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: k }); m.userData.detailed = true; return m; };
  const MT = {
    steel: std(0x2b313b, 0.46, 0.55, { panel: 5, tall: 4, grime: 0.3, seam: 0.5, vary: 0.2 }), metal: std(0x2b313b, 0.5, 0.5), tambor: skin(0x596270, 0.46, 0.4, 16), wall: std(0x3a434f, 0.6, 0.25, { panel: 6, tall: 9, grime: 0.3, seam: 0.55, vary: 0.14 }),
    hull: std(0xaeb5be, 0.5, 0.15, { panel: 6, tall: 4, grime: 0.34, seam: 0.5, vary: 0.12 }), conc: std(0x848b94, 0.9, 0.02, { panel: 8, tall: 6, grime: 0.3, seam: 0.4, vary: 0.14 }), frame: std(0xb4bcc6, 0.38, 0.6), cable: std(0x0d0f13, 0.55, 0.1),
    white: quilted(0xd2d7de), tank: skin(0xccd3db, 0.5, 0.05, 0), solar: solarCell(), soil: std(0x8d939b, 0.96, 0), paint: std(0xffffff, 0.6, 0.2),
    glowW: glow(0x202830, 0xdce9ff, 3.4), glowB: glow(0x081424, 0x4fa0ff, 3.0), glowA: glow(0x2a1404, 0xff9436, 2.8),
  };
  const skins = lunaSkins(); own.push(skins.armor.map, skins.armor.bump, skins.collar.map, skins.collar.bump);
  const skin2 = (k) => new THREE.MeshStandardMaterial({ map: skins[k].map, bumpMap: skins[k].bump, bumpScale: k === 'armor' ? 2.2 : 3, color: k === 'armor' ? 0xe6e9ee : 0xffffff, roughness: k === 'armor' ? 0.58 : 0.5, metalness: k === 'armor' ? 0.06 : 0.3, envMapIntensity: 0.7 });
  Object.assign(MT, { armor: skin2('armor'), armorD: skin2('armor'), collar: skin2('collar'), steelT: std(0x20252c, 0.5, 0.45), mega: megaMaterial() }); MT.armorD.color.set(0x59616d);
  MT.paint.vertexColors = true; for (const [k, m] of Object.entries(MT)) { own.push(m); if (!k.startsWith('glow')) lunarSun(m, uni, sun, false, null, /^(armorD?|collar|metal|steelT|steel|frame)$/.test(k) ? K.flood : null); }
  for (const [k, c, r, me, d] of [['wall', 0x4a5563, 0.6, 0.25, { panel: 6, tall: 9, grime: 0.3, seam: 0.55, vary: 0.14 }], ['steel', 0x39414d, 0.46, 0.5, { panel: 5, tall: 4, grime: 0.3, seam: 0.5, vary: 0.2 }], ['conc', 0x848b94, 0.9, 0.02, { panel: 8, tall: 6, grime: 0.3, seam: 0.4, vary: 0.14 }], ['hull', 0xaeb5be, 0.5, 0.15, { panel: 6, tall: 4, grime: 0.34, seam: 0.5, vary: 0.12 }], ['cable', 0x15181e, 0.5, 0.1, null], ['metal', 0x4a5563, 0.48, 0.4, null], ['white', 0, 0, 0, null]]) { const m = MT[k + 'N'] = k === 'white' ? quilted(0xd2d7de) : std(c, r, me, d); own.push(m); lunarSun(m, uni, sun, false, naveDir); }
  for (const k of ['armor', 'collar']) { const m = MT[k + 'N'] = skin2(k); own.push(m); m.color.multiplyScalar(0.72); lunarSun(m, uni, sun, false, naveDir); }
  for (const [k, list] of Object.entries(K.L)) {
    const g = mergeGeometries(list.map((q) => { for (const a of Object.keys(q.attributes)) if (!['position', 'normal', ...(/^(armor|collar)/.test(k) ? ['uv'] : [])].includes(a)) q.deleteAttribute(a); return q; }), false); list.forEach((q) => q.dispose());
    const m = new THREE.Mesh(g, MT[k]); m.receiveShadow = !k.startsWith('glow'); m.castShadow = m.receiveShadow && !/^(armorD?|collar|steelT|metal|mega|soil)$/.test(k);   // lejos de la pista: su sombra ya está en la textura de luz
    m.name = 'SELENE | ' + k; world.add(m); own.push(g);
  }
  for (const [g, role, mats, cast] of K.inst) { const im = new THREE.InstancedMesh(g, MT[role], mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = cast; im.receiveShadow = true; im.userData.chunkInst = !cast; im.name = 'SELENE | ' + role; world.add(im); own.push(im); }
  const moving = wheels.map(([p, ry, sc, tipo, w]) => { const l = tipo === 'rueda' ? rueda() : rotorCaracol(), g = mergeGeometries(l, false), m = new THREE.Mesh(g, tipo === 'rueda' ? MT.metal : MT.frame), piv = new THREE.Group(); l.forEach((q) => q.dispose()); own.push(g); m.name = 'SELENE | ' + tipo; m.userData.noChunk = true; piv.position.copy(p); piv.rotation.y = ry; piv.scale.setScalar(sc); piv.add(m); world.add(piv); return [m, w]; });
  uni.value = bakeLight(ground, K.stamps, track, sun, K.cold, K.warm); own.push(uni.value);

  // ── Halos de los focos ──
  {
    const n = K.lamps.length, p = new Float32Array(n * 3), a = new Float32Array(n * 2); K.lamps.forEach(([x, y, z, k, w], i) => { p.set([x, y, z], i * 3); a.set([k, w ? 1 : 0], i * 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(a, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
      vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec2 aK; varying vec2 vK; uniform float uPx; void main(){ vK = aK; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = clamp(uPx * 46000.0 * aK.x / max(d, 60.0), 2.0, 150.0); vK.y = aK.y; vK.x = smoothstep(9000.0, 1500.0, d) * smoothstep(20.0, 120.0, d);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec2 vK; void main(){\n#include <logdepthbuf_fragment>\nvec2 c = gl_PointCoord * 2.0 - 1.0; float r = length(c); float a = exp(-r * r * 42.0) * 1.7 + exp(-r * 4.6) * 0.34 * (1.0 - r); if (r > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.74, 0.88, 1.15), vec3(1.2, 0.68, 0.3), vK.y) * a * vK.x, 1.0); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; pts.name = 'SELENE | halos'; pts.onBeforeRender = (r) => { m.uniforms.uPx.value = r.getDrawingBufferSize(new THREE.Vector2()).y / 1080 * 0.5; }; world.add(pts); own.push(g, m);
  }

  // Intro: avenida de depósitos hacia el cohete, ascenso junto a los silos y giro sobre la base
  const gA = ground(A0.x, A0.z), introKeys = () => [
    [0.0, A0.clone().addScaledVector(dir, -20).setY(gA + 16), pad.clone().setY(pad.y + 52), 46],
    [4.2, A0.clone().addScaledVector(dir, 90).addScaledVector(nrm, 10).setY(gA + 46), pad.clone().setY(pad.y + 70), 48],
    [7.2, V(820, 235, -560), V(1040, 150, -120), 54],
    [9.5, V(700, 330, -330), V(-60, 40, 160), 60],
  ];
  console.info(`[SRS] SELENE base: ${K.lamps.length} focos · terreno ${(performance.now() - tg).toFixed(0)} ms · total ${(performance.now() - t0).toFixed(0)} ms`);
  return { ground, introKeys, fx: { update(dt) { for (const [m, w] of moving) m.rotation.z -= w * dt; } } };
}
