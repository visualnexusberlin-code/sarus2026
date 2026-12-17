// Siluetas industriales lejanas (dic. 2026): torres-pila monolíticas con aletas en escalera, antenas y grúas,
// repartidas en un anillo lejos del trazado y cargadas hacia el sol, para que se recorten a contraluz en la bruma.
// Solo cajas fusionadas en una malla (≈200 triángulos por torre); la niebla de altura (atmosphere.js) hace el resto:
// cuanto más lejos, más se funden con el color del cielo. Se activa por circuito con `skyline` en circuits.js:
//   skyline: { n, near, far, sunBias, h: [min, max], color, lamp, seed, drop, lift, free, rough, metal }
// Kit «orgullo y desgaste» (dic. 2026, mood board de Dear), todo opcional por circuito:
//   windows: { color, density, k }   ventanas por plantas en las fachadas; algunas columnas se encienden en barrido
//                                    vertical (la «señal» GENS) y otras están muertas o parpadean
//   streak:  [r, g, b]               chorreones verticales de desgaste (ácido, óxido, hollín) bajo cada junta
//   blink:   true                     las balizas de los remates parpadean desfasadas (cada una a su ritmo)
//   float:   { color, k }            envolturas de globo sobre las torres más altas, con cables (aerostatos de Venus)
//   beam:    { n, color, len }       haz vertical de colonia en las n torres más altas (acento complementario)
//   lasers:  { n, color }            láseres de navegación horizontales entre torres
// Coste: el cuerpo sigue siendo una malla; ventanas, chorreones y parpadeo van en el shader; envolturas, haces y
// láseres son 1 malla cada uno (≤ 4 órdenes de dibujo más por circuito).
import * as THREE from 'three';
import { groundAO, contactShadows } from './contact.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { CIUDAD2, SALA_GLSL } from './salas.js';
import { QUALITY } from './quality.js';
import { trackUniforms } from './dressing.js';

export function buildSkyline(world, track, ground, opts = {}, own = []) {
  let seed = opts.seed ?? 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const n = Math.round((opts.n ?? 60) * (QUALITY.lite ? 0.6 : 1));
  const [hMin, hMax] = opts.h ?? [220, 950];
  // centro y radio del trazado
  const F = track.frame(), pts = [];
  for (let s = 0; s < track.length; s += 40) { track.sample(s, F); pts.push(F.pos.clone()); }
  const C = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
  let R = 0, yMin = Infinity; for (const p of pts) { R = Math.max(R, Math.hypot(p.x - C.x, p.z - C.z)); yMin = Math.min(yMin, p.y); }
  const near = R + (opts.near ?? 900), far = R + (opts.far ?? 6500);
  const sun = CONFIG.atmosphere.sunDir, sunAz = Math.atan2(sun.z, sun.x);
  const clearOf = (x, z, d) => pts.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d);

  const body = [], lamps = [], tops = [], feet = []; let curBase = 0;
  const grounded = !!ground && !opts.free && !opts.drop;   // el pie se ve: zócalo, escombro y sombra de contacto
  const box = (list, cx, cy, cz, w, h, d, rot) => {
    const g = new THREE.BoxGeometry(w, h, d); g.rotateY(rot); g.translate(cx, cy, cz);
    if (list === body) g.setAttribute('aB', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(curBase), 1));
    if (list === lamps) { const ph = (((Math.sin(cx * 0.0131 + cz * 0.0173 + cy * 0.007) * 43758.5453) % 1) + 1) % 1;   // fase fija por posición: no altera la serie de colocación
      g.setAttribute('aPhase', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(ph), 1)); }
    list.push(g);
  };
  let placed = 0;
  for (let tries = 0; placed < n && tries < n * 20; tries++) {
    // la mayoría hacia el sol (contraluz), el resto alrededor
    const toSun = rnd() < (opts.sunBias ?? 0.65);
    // `cluster`: todas en un sector junto al trazado, como un anexo (NUEVA ITAKA: barrio colgado del borde de la isla)
    const K = opts.cluster;
    const az = K ? sunAz + (K.az ?? 0) + (rnd() - 0.5) * (K.spread ?? 0.6) : toSun ? sunAz + (rnd() - 0.5) * 1.9 : rnd() * Math.PI * 2;
    const r = near + Math.pow(rnd(), K ? 1.4 : 0.8) * (far - near);
    if (opts.claro && Math.abs(Math.atan2(Math.sin(az - sunAz), Math.cos(az - sunAz))) < opts.claro) continue;   // calle despejada hacia el sol (OLYMPUS: el domo)
    const x = C.x + Math.cos(az) * r, z = C.z + Math.sin(az) * r;
    if (!clearOf(x, z, K ? (K.clear ?? 400) : 600)) continue;
    let gy = ground && !opts.free ? ground(x, z) : yMin; if (!Number.isFinite(gy)) gy = yMin;
    // `drop`: la torre baja esa altura bajo el suelo (en órbita o sobre un mar de nubes no se le ve el pie)
    const drop = opts.drop ? opts.drop * (0.6 + 0.8 * rnd()) : 0, lift = opts.lift ? (rnd() - 0.3) * opts.lift : 0;
    const base = gy - (grounded ? 4 : 25) - drop + lift; curBase = grounded ? gy : base;
    const H = drop + hMin + Math.pow(rnd(), 1.6) * (hMax - hMin) * (0.6 + 0.4 * (r - near) / (far - near));   // las lejanas, más altas
    const rot = Math.atan2(C.x - x, C.z - z) + (rnd() - 0.5) * 0.6;
    const ca = Math.cos(rot), sa = Math.sin(rot);
    const at = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];
    const cols = 1 + Math.floor(rnd() * 4), W = H * (0.07 + rnd() * 0.06);
    for (let c = 0; c < cols; c++) {
      const h = H * (c === 0 ? 1 : 0.45 + rnd() * 0.5), w = W * (0.7 + rnd() * 0.6), d = W * (0.6 + rnd() * 0.5);
      const lx = (c - (cols - 1) / 2) * W * (1.05 + rnd() * 0.5), [px, pz] = at(lx, (rnd() - 0.5) * W * 0.6);
      box(body, px, base + h / 2, pz, w, h, d, rot);
      if (c === 0) tops.push({ x: px, z: pz, y: base + h, w, d, H: h, rot });
      // remate escalonado y antena
      const h2 = h * (0.06 + rnd() * 0.1);
      box(body, px, base + h + h2 / 2, pz, w * 0.55, h2, d * 0.55, rot);
      if (rnd() < 0.7) { const ha = h * (0.1 + rnd() * 0.22); box(body, px, base + h + h2 + ha / 2, pz, w * 0.06, ha, w * 0.06, rot); box(lamps, px, base + h + h2 + ha, pz, w * 0.12, w * 0.12, w * 0.12, rot); }
      // aletas en escalera: tramos de bandejas horizontales a un lado o a los dos
      const bands = 1 + Math.floor(rnd() * 3);
      for (let b = 0; b < bands; b++) {
        const y0 = h * (0.25 + rnd() * 0.55), cnt = 3 + Math.floor(rnd() * 9), gap = h * (0.018 + rnd() * 0.02);
        const span = w * (1.6 + rnd() * 1.6), side = rnd() < 0.5 ? 0 : (rnd() < 0.5 ? -1 : 1);
        for (let k = 0; k < cnt; k++) {
          const [fx, fz] = at(lx + side * span * 0.3, 0);
          box(body, fx, base + y0 + k * gap, fz, span, h * 0.006 + 1.2, d * 0.85, rot);
        }
      }
      // montantes de andamio sueltos
      if (rnd() < 0.5) { const [sx, sz] = at(lx + w * 0.75, 0); const hs = h * (0.4 + rnd() * 0.4); box(body, sx, base + hs / 2, sz, w * 0.05, hs, w * 0.05, rot); }
    }
    // `cluster.link`: pasarelas y una losa que unen la torre con el borde (no flota suelta)
    if (K && K.link) {
      const [rIn, y0] = K.link, len = Math.max(0, r - (R + rIn)) + W, [mx, mz] = at(0, len * 0.5 - W * 0.5);
      box(body, mx, yMin + y0, mz, W * 0.35, W * 0.22, len, rot);
      box(body, mx, yMin + y0 - W * 1.6, mz, W * 0.6, W * 0.45, len, rot);
      for (let k = 1; k < 4; k++) { const [tx, tz] = at(0, len * k / 4 - W * 0.5); box(body, tx, yMin + y0 - W * 0.8, tz, W * 0.08, W * 1.6, W * 0.08, rot); }
    }
    // grúa ocasional
    if (rnd() < 0.25) {
      const hc = H * (0.7 + rnd() * 0.5), [gx, gz] = at(W * (cols + 1), 0);
      box(body, gx, base + hc / 2, gz, W * 0.12, hc, W * 0.12, rot);
      const jib = H * (0.35 + rnd() * 0.3), [jx, jz] = at(W * (cols + 1) - jib * 0.35, 0);
      box(body, jx, base + hc, jz, jib, W * 0.08, W * 0.08, rot);
    }
    if (grounded) {
      // zócalo corrido bajo el grupo, muelles de carga y escombro al pie: el bloque nace del suelo, no está posado
      const span = W * (cols * 1.3 + 0.8), dep = W * 1.7, hp = 6 + rnd() * 14;
      box(body, x, gy + hp / 2 - 2, z, span, hp + 4, dep, rot);
      box(body, x, gy + hp + 0.6, z, span * 1.02, 1.2, dep * 1.03, rot);                   // cornisa del zócalo
      for (let k = 0; k < 3; k++) { const [qx, qz] = at((rnd() - 0.5) * span * 0.8, dep * 0.5 + 3); box(body, qx, gy + 3, qz, W * 0.3, 6, 5, rot); }
      for (let k = 0, nR = 7 + Math.floor(rnd() * 8); k < nR; k++) {
        const a = rnd() * Math.PI * 2, rr = Math.max(span, dep) * (0.55 + rnd() * 0.35), sz = 2 + rnd() * 7;
        const g = new THREE.BoxGeometry(sz * (0.8 + rnd()), sz * (0.4 + rnd() * 0.6), sz * (0.8 + rnd())); g.rotateY(rnd() * 3); g.rotateZ((rnd() - 0.5) * 0.5);
        g.translate(x + Math.cos(a) * rr, gy + sz * 0.15, z + Math.sin(a) * rr); g.setAttribute('aB', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(gy), 1)); body.push(g);
      }
      feet.push({ x, z, y: gy, rx: span * 0.5 + 26 + span * 0.12, rz: dep * 0.5 + 24 + dep * 0.12, rot });
    }
    placed++;
  }
  const mat = new THREE.MeshStandardMaterial({ color: opts.color ?? 0x1e1714, roughness: opts.rough ?? 1, metalness: opts.metal ?? 0 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x200805, emissive: opts.lamp ?? 0xff3a1a, emissiveIntensity: 3 });
  if (opts.windows || opts.streak) facadeShader(mat, opts);
  facadeRelief(mat);
  groundAO(mat, { reach: grounded ? 46 : 30, floor: grounded ? 0.22 : 0.4, key: 'skyAO' });
  mat.userData.detailed = true;   // el despiece de paneles de cerca (detail.js) se vuelve grano a esta distancia
  if (opts.blink) blinkShader(lampMat);
  own.push(mat, lampMat);
  const out = [];
  for (const [list, m] of [[body, mat], [lamps, lampMat]]) {
    if (!list.length) continue;
    const g = mergeGeometries(list, false); list.forEach((x) => x.dispose()); g.computeBoundingSphere(); own.push(g);
    const mesh = new THREE.Mesh(g, m); mesh.name = 'SKYLINE | industrial silhouettes'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    world.add(mesh); out.push(mesh);
  }
  if (grounded) contactShadows(world, feet, own, { name: 'SKYLINE | sombras de pie' });
  const add = (geos, m, name) => {
    if (!geos.length) { m.dispose(); return; }
    const g = mergeGeometries(geos, false); geos.forEach((x) => x.dispose()); g.computeBoundingSphere(); own.push(g, m);
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; world.add(mesh); out.push(mesh);
  };
  const tall = tops.slice().sort((a, b) => b.y - a.y);
  // aerostatos: envoltura de globo sobre las torres altas, sujeta con cuatro cables
  if (opts.float) {
    const env = [], cab = [], fk = opts.float.k ?? 0.4, up = new THREE.Vector3(0, 1, 0);
    for (const t of tall.slice(0, Math.max(1, Math.round(tall.length * fk)))) {
      const R = Math.max(t.w, t.d) * (1.2 + rnd() * 0.6), Ry = R * 0.62, cy = t.y + R * 0.55 + Ry;
      const e = new THREE.SphereGeometry(1, 20, 12); e.scale(R * 1.25, Ry, R); e.rotateY(t.rot); e.translate(t.x, cy, t.z); env.push(e);
      // cinturón de refuerzo
      const belt = new THREE.CylinderGeometry(R * 1.27, R * 1.27, Ry * 0.08, 14, 1, true); belt.scale(1, 1, 0.8); belt.rotateY(t.rot); belt.translate(t.x, cy - Ry * 0.15, t.z); env.push(belt);
      for (let k = 0; k < 4; k++) {
        const a = t.rot + k * Math.PI / 2 + Math.PI / 4;
        const A = new THREE.Vector3(t.x + Math.cos(a) * R * 0.8, cy - Ry * 0.55, t.z + Math.sin(a) * R * 0.7), B = new THREE.Vector3(t.x, t.y, t.z);
        const dir = B.clone().sub(A), len = dir.length();
        const c = new THREE.CylinderGeometry(R * 0.018 + 0.6, R * 0.018 + 0.6, len, 4, 1, true);
        c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())); c.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); cab.push(c);
      }
    }
    const envMat = new THREE.MeshStandardMaterial({ color: opts.float.color ?? 0xb08a80, roughness: 0.55, metalness: 0.35 });
    if (opts.streak) facadeShader(envMat, { streak: opts.streak });
    add(env.concat(cab), envMat, 'SKYLINE | aerostat envelopes');
  }
  // haz de colonia: cono aditivo que sube hasta perderse en la bruma (acento complementario)
  if (opts.beam) {
    const beams = [];
    for (const t of tall.slice(0, opts.beam.n ?? 2)) {
      const len = opts.beam.len ?? 5000, rB = Math.max(t.w, t.d) * 0.35, rT = rB * 6;
      const g = new THREE.CylinderGeometry(rT, rB, len, 16, 1, true); g.translate(t.x, t.y + len / 2, t.z); beams.push(g);
    }
    const bm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { uCol: { value: new THREE.Color(opts.beam.color ?? 0x5fe6ff) }, uTime: trackUniforms.uTime },
      vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uCol; uniform float uTime; varying vec2 vUv; varying vec3 vN, vV;
        void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
          float fade = pow(1.0 - vUv.y, 2.2) * smoothstep(0.0, 0.02, vUv.y);
          float pulse = 0.8 + 0.2 * sin(uTime * 1.3 - vUv.y * 40.0);
          gl_FragColor = vec4(uCol * 1.35, clamp(edge * fade * pulse * 0.7, 0.0, 1.0)); }`,
    });
    add(beams, bm, 'SKYLINE | colony beams');
  }
  // láseres de navegación: hilos horizontales entre torres vecinas
  if (opts.lasers) {
    const L = [], up = new THREE.Vector3(1, 0, 0);
    for (let k = 0; k < (opts.lasers.n ?? 6) && tops.length > 1; k++) {
      const a = tops[Math.floor(rnd() * tops.length)];
      let b = null, bd = Infinity; for (const t of tops) { const dd = (t.x - a.x) ** 2 + (t.z - a.z) ** 2; if (t !== a && dd < bd && dd > 4e4) { bd = dd; b = t; } }
      if (!b) continue;
      const y = Math.min(a.y, b.y) * (0.55 + rnd() * 0.35) + Math.max(a.y, b.y) * 0;
      const A = new THREE.Vector3(a.x, y, a.z), B = new THREE.Vector3(b.x, y, b.z), dir = B.clone().sub(A), len = dir.length();
      const g = new THREE.BoxGeometry(len, 14, 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())); g.translate((A.x + B.x) / 2, y, (A.z + B.z) / 2); L.push(g);
    }
    add(L, new THREE.MeshBasicMaterial({ color: opts.lasers.color ?? 0xff2a14, transparent: true, opacity: 0.85, depthWrite: false, fog: false }), 'SKYLINE | nav lasers');
  }
  console.info('[SRS] siluetas lejanas:', placed, 'torres ·', out.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), 'triángulos');
  return out;
}

// Fachadas: ventanas por plantas (con barrido vertical tipo «señal») y chorreones de desgaste, en espacio de mundo.
// A distancia, la rejilla se funde en su brillo medio (sin centelleo).
export function facadeShader(m, opts) {
  const W = opts.windows, ST = opts.streak, SA = CIUDAD2 && W?.salas;   // salas: { warm, cool, blue, k } → de cerca, cada hueco abre una sala (salas.js)
  const gv = (a) => `vec3(${a.map((x) => Number(x).toFixed(3)).join(',')})`;
  const wc = W ? new THREE.Color(W.color ?? 0xffb070) : null;
  const [CW, CH] = (W && W.cell) || [9, 7], SP = (W && W.scan) || 420;   // celda de ventana (m) y periodo del barrido
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = trackUniforms.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkW; varying vec3 vSkN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vSkW = (modelMatrix * vec4(transformed, 1.0)).xyz; vSkN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSkW; varying vec3 vSkN; uniform float uTime; vec3 skWinC = vec3(0.0);
      float skH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }${SA ? SALA_GLSL : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float skU = dot(vSkW.xz, vec2(-vSkN.z, vSkN.x));
        float skSide = 1.0 - smoothstep(0.4, 0.7, abs(vSkN.y));
        ${ST ? `{ float col = floor(skU / 3.5);
          float st = smoothstep(0.55, 1.0, skH(vec2(col, 7.0))) * (0.55 + 0.45 * fract(vSkW.y / (60.0 + 140.0 * skH(vec2(col, 3.0)))));
          float aa = clamp(1.0 - length(fwidth(vSkW)) / 6.0, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(${ST.map((x) => Number(x).toFixed(3)).join(',')}), st * skSide * mix(0.35, 1.0, aa)); }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${W ? `{ vec2 cell = vec2(skU / ${CW.toFixed(2)}, vSkW.y / ${CH.toFixed(2)}), ci = floor(cell), cf = fract(cell);
          float colH = skH(vec2(ci.x, 1.3));
          float lit = step(skH(ci), ${(W.density ?? 0.32).toFixed(3)});
          ${W.zones ? `{ // zonas habitadas: manzanas irregulares de plantas y columnas; dentro, ventanas de ancho y tono variables
            vec2 zc = floor(vec2(ci.x / (3.0 + floor(colH * 5.0)), ci.y / (2.0 + floor(skH(vec2(ci.x, 9.0)) * 6.0))));
            lit *= step(${(1 - (W.zones.k ?? 0.3)).toFixed(3)}, skH(zc + 3.7)) * step(0.25, cf.x + skH(ci + 5.0) * 0.4);
          }` : ''}
          float dead = step(0.93, skH(ci + 17.0)) * step(0.5, fract(uTime * (1.5 + colH * 4.0) + colH * 9.0));
          float win = step(0.18, cf.x) * step(cf.x, 0.82) * step(0.3, cf.y) * step(cf.y, 0.75);
          // barrido: una franja que sube por algunas columnas, como una señal que se lee
          float scan = step(0.82, colH) * smoothstep(0.0, 0.08, fract(vSkW.y / ${SP.toFixed(1)} - uTime * (0.05 + colH * 0.05) + colH * 7.0)) * (1.0 - smoothstep(0.08, 0.2, fract(vSkW.y / ${SP.toFixed(1)} - uTime * (0.05 + colH * 0.05) + colH * 7.0)));
          float sharp = clamp(1.0 - max(fwidth(cell.x), fwidth(cell.y)) * 1.6, 0.0, 1.0);
          ${W.zones ? `scan = 0.0; float v = win * lit * (1.0 - dead) * sharp * sharp * (0.55 + 0.9 * skH(ci + 2.0));   // de lejos, a oscuras: sin rejilla`
            : `float v = mix(${((W.density ?? 0.32) * 0.26).toFixed(3)}, win * max(lit * (1.0 - dead), scan), sharp) + scan * (1.0 - sharp) * 0.25;`}
          skWinC = vec3(${wc.r.toFixed(3)}, ${wc.g.toFixed(3)}, ${wc.b.toFixed(3)}) * v * skSide * ${(W.k ?? 1.6).toFixed(3)};
          ${SA ? `{ vec3 T = vec3(-vSkN.z, 0.0, vSkN.x), rdw = normalize(vSkW - cameraPosition), rd = vec3(dot(rdw, T), rdw.y, max(0.05, -dot(rdw, normalize(vSkN))));
            vec2 id = ci + floor(vSkN.xz * 5.0), q = cf * vec2(${CW.toFixed(2)}, ${CH.toFixed(2)}) + rd.xy * (0.2 / rd.z), e = fwidth(cell) * 0.75;
            vec2 w0 = smoothstep(vec2(0.14, 0.26) - e, vec2(0.14, 0.26) + e, cf) * (1.0 - smoothstep(vec2(0.86, 0.8) - e, vec2(0.86, 0.8) + e, cf));
            vec2 w1 = step(vec2(0.14, 0.26) * vec2(${CW.toFixed(2)}, ${CH.toFixed(2)}), q) * step(q, vec2(0.86, 0.8) * vec2(${CW.toFixed(2)}, ${CH.toFixed(2)}));
            float hueco = w0.x * w0.y * skSide * sharp, pane = w1.x * w1.y, mull = 1.0 - smoothstep(0.012, 0.012 + e.x, abs(cf.x - 0.5));
            vec3 c2 = salaCaja(clamp(q, vec2(0.02), vec2(${(CW - 0.02).toFixed(2)}, ${(CH - 0.02).toFixed(2)})), ${CW.toFixed(2)}, ${CH.toFixed(2)}, rd, id);
            float h3 = skH(id * 2.9 + 9.0); c2 = mix(c2, vec3(0.27, 0.25, 0.22) * (0.75 + 0.25 * step(0.5, fract(q.y * 5.0))), step(1.0 - (h3 > 0.6 ? (h3 - 0.6) * 1.5 : 0.0), (cf.y - 0.26) / 0.54));
            float tk = skH(id * 1.9 + 3.0); vec3 tone = tk < 0.6 ? ${gv(SA.warm)} : tk < 0.92 ? ${gv(SA.cool)} : ${gv(SA.blue)};
            float on = max(lit * (1.0 - dead), scan * 0.8);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.4, vec3(0.012, 0.014, 0.018) + c2 * 0.03, pane), hueco * (1.0 - 0.8 * mull));
            roughnessFactor = mix(roughnessFactor, 0.16, hueco * pane);
            skWinC = mix(skWinC, c2 * tone * on * pane * (1.0 - 0.85 * mull) * (0.6 + 0.7 * skH(id + 2.0)) * ${(SA.k ?? 1.5).toFixed(2)}, hueco) * mix(1.0, step(0.001, hueco), sharp); }` : ''} }` : ''}`)
      // las ventanas atraviesan la bruma: se suman después de la niebla, que solo se come la mitad de su brillo
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        #ifdef USE_FOG
          gl_FragColor.rgb += skWinC * (1.0 - fogA * 0.55);
        #else
          gl_FragColor.rgb += skWinC;
        #endif`);
  };
  const base = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => base() + '|skyFacade' + (W ? 'w' + (W.color ?? 0) + (W.density ?? 0) + CW + CH + SP + (W.zones ? 'z' + (W.zones.k ?? 0.3) : '') + (SA ? 'salas' : '') : '') + (ST ? 's' + ST.join() : '');
}

function blinkShader(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = trackUniforms.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPhase; varying float vPh;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPh = aPhase;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPh; uniform float uTime;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float ph = fract(uTime * (0.45 + vPh * 0.5) + vPh * 13.0); totalEmissiveRadiance *= 0.12 + 1.6 * exp(-ph * 7.0); }');
  };
  const base = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => base() + '|skyBlink';
}

// Baliza intermitente por posición de mundo (fase fija por celda de 6 m): sin atributos, sobrevive a la fusión de geometrías.
export function blinkByPos(m, uT, key = 'blinkPos') {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBkW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vBkW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBkW; uniform float uT;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float h = fract(sin(dot(floor(vBkW / 6.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453); float ph = fract(uT * (0.5 + h * 0.4) + h * 13.0); totalEmissiveRadiance *= 0.08 + 1.7 * exp(-ph * 8.0); }');
  };
  m.customProgramCacheKey = () => key;
}

// Relieve de fachada para bloques lisos vistos de cerca y de lejos: forjados cada planta, pilastras,
// cornisas cada ~8 plantas que pillan la luz por arriba y sombrean por debajo. Se desvanece con fwidth
// (sin grano a distancia) y se mezcla con lo que ya pinte el material.
export function facadeRelief(m, { floorH = 4.2, bay = 7.5, every = 8 } = {}) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFrW; varying vec3 vFrN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vFrW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFrN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFrW; varying vec3 vFrN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n = normalize(vFrN); float side = 1.0 - smoothstep(0.35, 0.6, abs(n.y));
          float u = dot(vFrW.xz, vec2(-n.z, n.x));
          float fy = vFrW.y / ${floorH.toFixed(2)}, fu = u / ${bay.toFixed(2)};
          float aaF = clamp(1.0 - fwidth(fy) * 2.5, 0.0, 1.0), aaB = clamp(1.0 - fwidth(fu) * 2.5, 0.0, 1.0);
          float slab = 1.0 - smoothstep(0.0, 0.12, abs(fract(fy) - 0.06));              // canto de forjado
          float pil = 1.0 - smoothstep(0.0, 0.07, abs(fract(fu) - 0.5));                 // pilastra
          float cy = fract(vFrW.y / ${(floorH * every).toFixed(2)});
          float aaC = clamp(1.0 - fwidth(vFrW.y / ${(floorH * every).toFixed(2)}) * 8.0, 0.0, 1.0);
          float cTop = smoothstep(0.0, 0.015, cy) * (1.0 - smoothstep(0.015, 0.03, cy));   // cornisa: arista clara
          float cSh = smoothstep(0.03, 0.04, cy) * (1.0 - smoothstep(0.04, 0.09, cy));     // y su sombra debajo
          float k = 1.0 - 0.28 * slab * aaF - 0.22 * pil * aaB - 0.35 * cSh * aaC + 0.35 * cTop * aaC;
          // variación por crujía: paneles de distinto curtido, con media constante a distancia
          float pv = fract(sin(dot(floor(vec2(fu, fy / 3.0)), vec2(127.1, 311.7))) * 43758.5453);
          k *= mix(1.0, 0.86 + 0.28 * pv, aaB * aaF);
          diffuseColor.rgb *= mix(1.0, k, side); }`);
  };
  m.customProgramCacheKey = () => prevKey() + '|facRelief' + floorH + bay + every;
  return m;
}
