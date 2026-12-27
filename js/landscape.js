// ARCADIA: paisaje terrestre y colorido sobre la geometría de SELENE (mismo GLB).
// Terreno (hierba, roca ocre, campos de lavanda / girasol / amapola, playas), mar turquesa,
// fachadas mediterráneas, piezas pintadas y arbolado instanciado (cipreses, pinos piñoneros, arbustos en flor).
import * as THREE from 'three';
import { facadeRelief } from './skyline.js';
import { cofferPatch, cofferKey } from './facades.js';
import { CIUDAD2 } from './salas.js';
import { lavaUniforms } from './atmosphere.js';

const NOISE = /* glsl */`
  float th(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(th(i), th(i+vec2(1,0)), f.x), mix(th(i+vec2(0,1)), th(i+vec2(1,1)), f.x), f.y); }
`;
const worldVarying = (sh, v = 'vLW') => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\nvarying vec3 ${v};\nvarying vec3 ${v}N;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${v} = (modelMatrix * vec4(transformed, 1.0)).xyz;\n${v}N = normalize(mat3(modelMatrix) * objectNormal);`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 ${v};\nvarying vec3 ${v}N;\n${NOISE}`);
};

// ── Terreno ──
export function terrainMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  m.onBeforeCompile = (sh) => {
    worldVarying(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      {
        vec3 P = vLW; float up = normalize(vLWN).y;
        float n1 = tn(P.xz * 0.012), n2 = tn(P.xz * 0.05), n3 = tn(P.xz * 0.23);
        float grassM = smoothstep(0.5, 0.74, up + (n2 - 0.5) * 0.3);
        vec3 grass = mix(vec3(0.17, 0.36, 0.08), vec3(0.46, 0.55, 0.14), n1) * (0.78 + 0.42 * n3);
        float strata = tn(vec2(P.y * 0.085, (P.x + P.z) * 0.006));
        vec3 rock = mix(vec3(0.56, 0.38, 0.24), vec3(0.83, 0.67, 0.46), smoothstep(0.25, 0.75, strata)) * (0.72 + 0.36 * n3);
        vec3 col = mix(rock, grass, grassM);
        // parcelas agrícolas y campos solares: retícula girada, subdividida, tonos apagados, lindes y surcos
        {
          vec2 R = mat2(0.866, -0.5, 0.5, 0.866) * P.xz;
          vec2 pc = R / 110.0, pid = floor(pc), q = fract(pc);
          if (th(pid * 1.31) > 0.5) { pid.x += step(0.5, q.x) * 0.5; q.x = fract(q.x * 2.0); }
          if (th(pid * 2.17 + 4.0) > 0.6) { pid.y += step(0.5, q.y) * 0.25; q.y = fract(q.y * 2.0); }
          float zone = smoothstep(0.42, 0.52, tn(P.xz * 0.0022 + 7.0)) * smoothstep(0.84, 0.93, up);
          float k = th(pid + 5.1);
          vec3 pc1 = k < 0.24 ? vec3(0.74, 0.63, 0.38) : k < 0.44 ? vec3(0.4, 0.45, 0.2) : k < 0.6 ? vec3(0.56, 0.6, 0.42)
            : k < 0.74 ? vec3(0.66, 0.5, 0.3) : k < 0.82 ? vec3(0.5, 0.47, 0.58) : vec3(0.1, 0.13, 0.18);
          float solar = step(0.82, k);
          float dir = step(0.5, th(pid + 9.3));
          float rowsC = mix(q.x, q.y, dir) * 28.0;
          float rowsM = 0.82 + 0.18 * step(0.5, fract(rowsC));
          vec2 sg = abs(fract(q * vec2(9.0, 5.0)) - 0.5);
          float solarGrid = 1.0 - smoothstep(0.0, 0.06, 0.5 - max(sg.x, sg.y));
          vec3 fcol = solar > 0.5 ? mix(vec3(0.1, 0.13, 0.18), vec3(0.55, 0.6, 0.66), solarGrid * 0.6) : pc1 * rowsM * (0.9 + 0.2 * n3);
          float edge = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y));
          float hedge = 1.0 - smoothstep(0.012, 0.03, edge);
          fcol = mix(fcol, vec3(0.2, 0.28, 0.1), hedge * (1.0 - solar) + hedge * solar * 0.3);
          col = mix(col, fcol, zone);
        }
        // playas y roca clara junto al mar
        float sand = 1.0 - smoothstep(-50.0, -38.0, P.y + (n2 - 0.5) * 8.0);
        col = mix(col, vec3(0.9, 0.8, 0.6), sand);
        // atardecer (MOOD PICS, dic. 2026): verde menos saturado y algo dorado, para que la costa se funda con la bruma ámbar
        col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.78) * vec3(1.03, 1.0, 0.92);
        diffuseColor.rgb = col;
      }`);
  };
  return m;
}

// ── Mar: azul profundo (antes turquesa de mediodía), oleaje suave que se aplana con la distancia (sin dibujo repetido) ──
export function seaMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0f6f8a, roughness: 0.08, metalness: 0.0, envMapIntensity: 0.9 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = lavaUniforms.uTime;
    worldVarying(sh, 'vSW');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        {
          float n = tn(vSW.xz * 0.0012 + uTime * 0.002) * 0.7 + tn(vSW.xz * 0.0045 - uTime * 0.004) * 0.3;
          diffuseColor.rgb = mix(vec3(0.01, 0.06, 0.11), vec3(0.025, 0.13, 0.18), smoothstep(0.2, 0.85, n));
        }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        {
          vec2 q = vSW.xz;
          float t = uTime;
          vec2 w = vec2(sin(q.x * 0.045 + t * 1.1) + sin((q.x + q.y) * 0.07 - t * 1.4) * 0.6 + (tn(q * 0.08 + t * 0.2) - 0.5) * 1.6,
                        sin(q.y * 0.05 - t * 0.9) + sin((q.y - q.x) * 0.083 + t * 1.2) * 0.6 + (tn(q * 0.08 - t * 0.2 + 4.0) - 0.5) * 1.6);
          float fade = 1.0 - smoothstep(120.0, 1400.0, length(vSW - cameraPosition));   // lejos, el dibujo de las olas se repetía: se aplana
          normal = normalize(normal + mat3(viewMatrix) * vec3(w.x, 0.0, w.y) * (0.012 + 0.05 * fade));
        }`);
  };
  return m;
}

// Envejecimiento (MOOD PICS, dic. 2026): chorreones verticales, manchas amplias y base más sucia; estructuras gastadas
// por la atmósfera y el tiempo. Usa las coordenadas de mundo del casetón (vCfW / vCfN). Se funde con la distancia.
const WEATHER = /* glsl */`
  {
    vec3 Nw2 = normalize(vCfN);
    float side = 1.0 - smoothstep(0.35, 0.6, abs(Nw2.y));
    vec3 T2 = normalize(cross(vec3(0.0, 1.0, 0.0), Nw2) + vec3(1e-5));
    float u = dot(vCfW, T2);
    float wh(vec2 p);
    float aa = clamp(1.0 - length(fwidth(vCfW)) / 5.0, 0.0, 1.0);
    float col = floor(u / 1.7);
    float st = smoothstep(0.45, 1.0, fract(sin(col * 91.37) * 43758.5453)) * (0.45 + 0.55 * fract(vCfW.y / (24.0 + 60.0 * fract(sin(col * 17.1) * 9137.7))));
    vec2 bq = floor(vec2(u, vCfW.y) / 46.0);
    float patch2 = fract(sin(dot(bq, vec2(12.9898, 78.233))) * 43758.5453);
    float dark = 1.0 - (0.26 * st * aa + 0.16 * patch2) * side;
    diffuseColor.rgb *= dark;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 0.88, 0.8), 0.5 * side);   // pátina cálida
  }`.replace('float wh(vec2 p);', '');

// ── Fachadas: color por manzana (cal, terracota, ocre, azul, rosa), ventanas de día ──
export function facadeMaterial(base) {
  const m = base.clone();
  m.userData.painted = true;                 // color por edificio (aSeed), no por celda del mundo
  const co = { cell: 5.5, levels: 3, zone: 40, depth: 1.0, recess: 0.55 };
  // ?ciudad2: vidrio de día. Cada hoja con su inclinación (el reflejo se rompe), estores, sombra bajo el forjado y montantes;
  // en el casetón, vidrio oscuro al fondo. Sin luces: es una ciudad al sol.
  const D = CIUDAD2;
  if (D) Object.assign(co, { cell: 3.6, levels: 2, zone: 28.8, salas: { glass: [0.06, 0.085, 0.1], lit: 0.0, k: 0.0, dark: 1.0, warm: [1, 1, 1], cool: [1, 1, 1], blue: [1, 1, 1], env: 0.7 } });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeed; varying float vSeed;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed = aSeed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeed;')
      .replace('void main() {', 'void main() {\n  float fcGlass = 0.0; vec2 fcTilt = vec2(0.0);')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      {
        float h = vSeed;
        vec3 pal = h < 0.3 ? vec3(0.94, 0.92, 0.87) : h < 0.45 ? vec3(0.8, 0.56, 0.44) : h < 0.6 ? vec3(0.9, 0.8, 0.6)
          : h < 0.74 ? vec3(0.62, 0.74, 0.8) : h < 0.86 ? vec3(0.86, 0.7, 0.66) : vec3(0.97, 0.96, 0.93);
        pal = mix(pal, vec3(0.5, 0.49, 0.46), 0.4);          // atardecer: cal y pastel envejecidos, más hormigón
        diffuseColor.rgb = pal;
        // tres familias de edificio por semilla (antes todos eran cajas pastel con el mismo casetón y desde la pista
        // se leían como bloques blancos): torres de vidrio con forjados, bloques de cal con ventanas corridas, y el
        // casetón op-art de siempre. Las bandas se suavizan con la distancia (fwidth) para no hacer moiré.
        vec3 Nw = normalize(vCfN);
        if (abs(Nw.y) < 0.45) {
          float ty = fract(h * 7.31 + 0.17);
          float fy = vCfW.y / 3.6, wy = fwidth(fy), fl = fract(fy);
          float far = smoothstep(0.25, 0.6, wy);                         // a lo lejos, el promedio del dibujo
          vec3 glass = mix(vec3(0.07, 0.13, 0.18), vec3(0.12, 0.17, 0.16), fract(h * 13.7)) * (0.85 + 0.3 * fract(h * 29.1));
          ${D ? 'glass = mix(vec3(0.1, 0.27, 0.37), vec3(0.17, 0.31, 0.3), fract(h * 13.7)) * (0.55 + 0.55 * fract(h * 29.1));' : ''}
          if (ty < 0.42) {
            // torre de vidrio: forjado claro de 0,7 m y montantes cada 1,6 m
            float slab = 1.0 - smoothstep(0.19 - wy, 0.19 + wy, fl);
            float u = dot(vCfW, cfT) / 1.6, wu = fwidth(u);
            float mull = 1.0 - smoothstep(0.05 - wu, 0.05 + wu, abs(fract(u) - 0.5) * 2.0 - 0.9);
            float g = mix((1.0 - slab) * (1.0 - 0.6 * mull), 0.72, far);
            diffuseColor.rgb = mix(pal * 0.92, glass, g);
            fcGlass = g; cf.xy = vec2(0.0);
            ${D ? `{ cfPane = 0.0; float nr = 1.0 - smoothstep(0.12, 0.4, max(wy, wu)); vec2 pid = vec2(floor(u), floor(fy)) + floor(h * 91.0);
              fcTilt = (vec2(cfh(pid), cfh(pid + 5.1)) - 0.5) * vec2(0.05, 0.035) * g * nr;
              float est = step(0.62, cfh(pid * 1.3 + 2.0)) * step(1.0 - 0.75 * cfh(pid + 9.0), (fl - 0.19) / 0.81);                  // estores a media altura
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.48, 0.43), est * g * nr * 0.55); fcGlass *= 1.0 - 0.45 * est * nr;
              diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.86, 1.0, fl) * nr;                                                     // sombra bajo el forjado
              diffuseColor.rgb *= 0.9 + 0.2 * cfh(vec2(floor(fy / 11.0), floor(h * 37.0)));                                        // plantas técnicas: cambio leve de tono
              float tec = step(10.0, mod(floor(fy) + floor(h * 11.0), 11.0)); diffuseColor.rgb = mix(diffuseColor.rgb, pal * 0.5 * (0.75 + 0.25 * step(0.5, fract(u * 4.0)) * nr), tec * (1.0 - smoothstep(0.5, 1.4, wy))); fcGlass *= 1.0 - tec * (1.0 - smoothstep(0.5, 1.4, wy)); }` : ''}
          } else if (ty < 0.78) {
            // cal o color con ventana corrida por planta (1,5 m de alto)
            float win = smoothstep(0.38 - wy, 0.38 + wy, fl) * (1.0 - smoothstep(0.8 - wy, 0.8 + wy, fl));
            float g = mix(win, 0.42, far);
            diffuseColor.rgb = mix(pal, glass * 1.1, g);
            fcGlass = g * 0.85; cf.xy *= ${D ? '0.0' : '0.3'};
            ${D ? `{ cfPane = 0.0; float u = dot(vCfW, cfT) / 1.8, wu = fwidth(u), nr = 1.0 - smoothstep(0.12, 0.4, max(wy, wu)); vec2 pid = vec2(floor(u), floor(fy)) + floor(h * 91.0);
              float pil = 1.0 - smoothstep(0.1 - wu, 0.1 + wu, abs(fract(u / 4.0) - 0.5) * 4.0 - 1.72 + 0.0), mon = smoothstep(0.43 - wu, 0.43 + wu, abs(fract(u) - 0.5));
              pil = 1.0 - pil;                                                                                                       // machones macizos cada cuatro huecos
              float est = step(0.5, cfh(pid * 1.3 + 2.0)) * step(0.8 - 0.4 * cfh(pid + 9.0), fl);
              vec3 muro = pal * (0.94 + 0.12 * cfh(vec2(floor(fy), floor(h * 53.0))));
              diffuseColor.rgb = mix(diffuseColor.rgb, muro, pil * win * nr); fcGlass *= 1.0 - pil * nr;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.19), mon * win * (1.0 - pil) * nr * 0.7);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.47, 0.41), est * win * (1.0 - pil) * nr * 0.6); fcGlass *= 1.0 - 0.5 * est * nr;
              diffuseColor.rgb *= 1.0 - 0.5 * win * smoothstep(0.66, 0.8, fl) * nr;                                                 // dintel en sombra
              diffuseColor.rgb *= 1.0 + 0.14 * (smoothstep(0.3, 0.34, fl) - smoothstep(0.36, 0.39, fl)) * nr;                        // alféizar que coge el sol
              fcTilt = (vec2(cfh(pid), cfh(pid + 5.1)) - 0.5) * vec2(0.05, 0.035) * win * (1.0 - pil) * nr; }` : ''}
          }
          // zócalo más oscuro y oclusión al pie de cada planta baja (una franja de 4 m sobre el terreno local no se conoce: se usa la cota absoluta baja)
          diffuseColor.rgb *= 1.0 - 0.18 * (1.0 - smoothstep(-40.0, -10.0, vCfW.y));
        }${D ? ` else if (Nw.y > 0.6) {
          // cubiertas de la Tierra futura: jardín (algo más de la mitad), placas solares o terraza clara
          float rs = fract(h * 17.3), wr = fwidth(vCfW.x), lejos = smoothstep(0.6, 2.5, wr);
          if (rs < 0.56) { float n = mix(cfh(floor(vCfW.xz / 2.5) + floor(h * 71.0)), 0.5, lejos); diffuseColor.rgb = mix(vec3(0.16, 0.27, 0.1), vec3(0.3, 0.4, 0.16), n); }
          else if (rs < 0.86) { vec2 g = fract(vCfW.xz / vec2(2.2, 1.2)); float lw = (1.0 - smoothstep(0.0, 0.08 + wr, min(g.x, g.y))) * (1.0 - lejos); diffuseColor.rgb = mix(vec3(0.05, 0.08, 0.13), vec3(0.45, 0.45, 0.43), lw * 0.7 + 0.12 * lejos); fcGlass = 0.35; }
        }` : ''}
      }
      ${WEATHER}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.08, fcGlass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.85, fcGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 0.0;');
    if (D) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (dot(fcTilt, fcTilt) > 0.0) normal = normalize(normal + (viewMatrix * vec4(cfT * fcTilt.x + cfB * fcTilt.y, 0.0)).xyz);`);
    // el vidrio devuelve un cielo más frío y contenido que la cal: así se separan torres de vidrio y bloques de piedra
    if (D) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance *= mix(vec3(1.0), vec3(0.62, 0.85, 1.0) * (0.7 + 0.6 * smoothstep(-40.0, 260.0, vCfW.y)), fcGlass);
      #endif`);
    cofferPatch(sh, co);
  };
  m.customProgramCacheKey = () => 'facadeArc3' + cofferKey(co);
  m.emissiveIntensity = 1;
  m.metalness = 0.05; m.roughness = 0.7;
  return m;
}

// ── SELENE: torres de grafito con ventanas encendidas por plantas (antes la textura del GLB, teñida de naranja,
// se leía como corcho o herrumbre: ruido sin plantas ni ventanas). Casetón fino con ventanas cálidas y frías dispersas. ──
// Muro cortina compartido (SELENE, boxes de TRITÓN y PLUTÓN): plantas con vidrio y antepecho, montantes, pilastras,
// plantas técnicas, zócalo, alféizares que pillan el sol, chorreones, ventanas encendidas por zonas y faldón de polvo.
const V = (c) => `vec3(${c.map((x) => (+x).toFixed(4)).join(', ')})`;
export const CURTAIN_LUNAR = { panel: [0.1, 0.1, 0.104], pier: [0.06, 0.061, 0.064], glass: [0.004, 0.005, 0.007], dust: [0.16, 0.158, 0.152], dustK: 0.85, roof: [0.1, 0.099, 0.097],
  warm: [1.0, 0.68, 0.38], cool: [0.75, 0.88, 1.0], coolK: 0.18, floor: 3.6, attr: true, groundY: null, key: 'lunar' };
export function curtainWall(m, opt = {}) {
  const o = { ...CURTAIN_LUNAR, ...opt };
  const prev = o.keepPrev ? m.onBeforeCompile : null;
  m.onBeforeCompile = (sh, r) => {
    prev && prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${o.attr ? 'attribute float aB;' : 'const float aB = 0.0;'} varying vec3 vLfW; varying vec3 vLfN; varying float vLfH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vLfW = (modelMatrix * vec4(transformed, 1.0)).xyz; vLfN = normalize(mat3(modelMatrix) * objectNormal); vLfH = vLfW.y - (aB == 0.0 ? ${o.groundY === null ? '-1e4' : o.groundY.toFixed(2)} : aB);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLfW; varying vec3 vLfN; varying float vLfH;
      float lfh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float lfn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(lfh(i), lfh(i+vec2(1,0)), f.x), mix(lfh(i+vec2(0,1)), lfh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('void main() {', 'void main() {\n  float lfGlass = 0.0, lfLit = 0.0, lfBev = 0.0, lfWall = 0.0; vec3 lfT = vec3(1.0, 0.0, 0.0); vec2 lfId = vec2(0.0); float lfZone = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 N = normalize(vLfN);
        lfWall = 1.0 - smoothstep(0.35, 0.6, abs(N.y));
        lfT = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-5));
        float u = dot(vLfW, lfT), hy = vLfH;
        vec2 bld = floor(vLfW.xz / 140.0);                       // variación por manzana
        float fy = hy / ${o.floor.toFixed(2)}, fl = fract(fy), flId = floor(fy), wy = fwidth(fy);
        float bay = u / 1.6, wb = fwidth(bay);
        float near = 1.0 - smoothstep(0.18, 0.55, max(wy, wb));  // 1 = se lee el detalle
        float mid = 1.0 - smoothstep(0.6, 2.0, wy);              // se leen las plantas
        float mech = step(8.0, mod(flId + floor(lfh(bld) * 9.0), 9.0));
        float plinth = 1.0 - step(${(o.plinth ?? 7).toFixed(2)}, hy);
        float pier = 1.0 - step(0.13, fract(bay / 6.0 + lfh(bld + 3.0)));
        float gl = smoothstep(0.30 - wy, 0.30 + wy, fl) * (1.0 - smoothstep(0.90 - wy, 0.90 + wy, fl));
        float mull = 1.0 - smoothstep(0.0, 0.06 + wb, abs(fract(bay) - 0.5) - 0.44);
        lfGlass = gl * (1.0 - mech) * (1.0 - pier) * (1.0 - plinth) * lfWall;
        float tone = 0.9 + 0.2 * lfh(bld + 7.0);
        vec3 panel = ${V(o.panel)} * tone, glass = ${V(o.glass)}, pierC = ${V(o.pier)} * tone;
        vec3 c = mix(panel, glass, lfGlass * mix(1.0, 0.8, mull * near));
        c = mix(c, pierC, pier * lfWall);
        // planta técnica: lamas verticales
        c *= mix(1.0, 0.72 + 0.28 * step(0.5, fract(u / 0.45)), mech * lfWall * near);
        // zócalo: más oscuro, con portales encendidos sueltos
        c = mix(c, ${V(o.pier)} * 0.7 * tone, plinth * lfWall);
        // chorreones bajo cada antepecho y suciedad de base
        float streak = lfn(vec2(u * 0.7, hy * 0.06)) * (1.0 - fl) * (1.0 - lfGlass);
        c *= 1.0 - 0.25 * streak * near;
        // de lejos: tono medio de la fachada (vidrio y paneles mezclados), sin dibujo
        vec3 avg = mix(panel, glass, 0.55) * mix(1.0, 0.9, mech);
        c = mix(avg, c, mix(mid * 0.6, 1.0, near));
        // faldón de polvo de regolito al pie: el bloque sale del suelo
        float dust = (1.0 - smoothstep(0.6, 2.6 + 1.4 * lfn(vec2(u * 0.18, 2.0)), hy)) * step(-1.0, hy);
        c = mix(c, ${V(o.dust)}, dust * ${o.dustK.toFixed(2)});
        // cubiertas: chapa gris con polvo
        c = mix(${V(o.roof)} * (0.85 + 0.3 * lfn(vLfW.xz * 0.05)), c, lfWall);
        diffuseColor.rgb = c;
        // alféizar (arista superior del antepecho) y dintel: la normal se inclina, el sol los marca
        lfBev = (smoothstep(0.24, 0.3, fl) - smoothstep(0.3, 0.33, fl)) - (smoothstep(0.9, 0.93, fl) - smoothstep(0.93, 0.98, fl)) * 0.6;
        lfBev *= lfWall * near * (1.0 - plinth) * (1.0 - mech);
        lfId = vec2(floor(bay), flId); lfZone = lfh(floor(vec2(bay / 6.0, flId / 4.0)) + bld * 1.3);
        lfLit = lfGlass * step(1.0 - lfZone * 0.5, lfh(lfId + bld * 2.1)) * step(0.3, lfh(vec2(flId, bld.x) * 0.71));
        lfLit += plinth * lfWall * step(0.93, lfh(floor(vec2(u / 4.0, 0.0)) + bld)) * (1.0 - step(3.2, hy));   // entradas
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.14, lfGlass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.0, lfGlass);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (abs(lfBev) > 0.001) { vec3 nw = normalize(normalize(vLfN) + vec3(0.0, 0.9, 0.0) * lfBev); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = vec3(0.0);
        { float far = 1.0 - smoothstep(0.1, 0.4, fwidth(vLfH / ${o.floor.toFixed(2)}));
          vec3 wc = mix(${V(o.warm)}, ${V(o.cool)}, step(${(1 - o.coolK).toFixed(2)}, lfh(lfId * 1.9)));
          float cell = smoothstep(0.12, 0.2, abs(fract(dot(vLfW, lfT) / 1.6) - 0.5) * 2.0 + 0.0) ;
          totalEmissiveRadiance += wc * mix(lfLit * (1.4 + 1.2 * lfh(lfId * 2.3)) * (1.0 - cell * 0.0), lfGlass * (0.01 + 0.025 * lfZone), 1.0 - far); }`);
  };
  m.customProgramCacheKey = () => 'curtain6|' + o.key;
  return m;
}

export function lunarFacadeMaterial(base) {
  // Bloques de la estación lunar (dic. 2026, rehecho): muro cortina con escala legible a cualquier distancia (curtainWall)
  const m = base.clone();
  m.map = null; m.emissiveMap = null; m.normalMap = null; m.roughnessMap = null; m.metalnessMap = null; m.aoMap = null;
  m.color.setRGB(1, 1, 1); m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1;
  m.metalness = 0.12; m.roughness = 0.82; m.envMapIntensity = 0.35;   // cielo negro: poco reflejo de entorno
  return curtainWall(m, CURTAIN_LUNAR);
}

// ── Piezas pintadas por celdas del mundo (cada monolito / bloque con su color) ──
export function paintedMaterial(base, palette, cell = 240) {
  const m = base.clone();
  m.color.setRGB(1, 1, 1);
  m.metalness = 0.08; m.roughness = 0.72;
  m.userData.painted = true;                 // la fusión añade aSeed (uno por pieza): cada pieza un color entero
  const cols = palette.map((h) => new THREE.Color(h));
  const co = { cell: 7, levels: 3, zone: 56, depth: 0.95, recess: 0.16 };
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeed; varying float vSeed;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed = aSeed;');
    const list = cols.map((c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeed;')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      {
        int k = int(floor(vSeed * ${list.length}.0));
        vec3 c = ${list.map((v, i) => i < list.length - 1 ? `k == ${i} ? ${v} : ` : v).join('')};
        diffuseColor.rgb *= c;
      }
      ${WEATHER}`);
    cofferPatch(sh, co);
  };
  m.customProgramCacheKey = () => 'painted2' + palette.join(',') + cofferKey(co);
  return m;
}

// ── Arbolado ──
// Muestrea triángulos del terreno orientados hacia arriba y reparte cipreses, pinos y arbustos en flor.
export function plantTrees(parent, landMeshes, track, count = 2600, sitios = false) {   // sitios: solo devuelve dónde (bosque.js planta)
  const tris = [], areas = [];
  let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const o of landMeshes) {
    const g = o.geometry, p = g.attributes.position, idx = g.index;
    const tc = idx ? idx.count / 3 : p.count / 3;
    for (let t = 0; t < tc; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(p, i0).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(p, i1).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(p, i2).applyMatrix4(o.matrixWorld);
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      const ar = n.length() / 2;
      if (ar < 1) continue;
      n.normalize();
      if (Math.abs(n.y) < 0.8) continue;
      if ((a.y + b.y + c.y) / 3 < -38) continue;           // ni en la playa ni bajo el agua
      tris.push([a.clone(), b.clone(), c.clone()]);
      total += ar; areas.push(total);
    }
  }
  if (!tris.length) return null;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const clump = (x, z) => Math.sin(x * 0.011) * Math.sin(z * 0.013 + 1.7) + Math.sin((x + z) * 0.004) * 0.8;
  const spots = [];
  const loc = {};
  for (let k = 0; k < count * 4 && spots.length < count; k++) {
    const r = rnd() * total;
    let lo = 0, hi = areas.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < r) lo = mid + 1; else hi = mid; }
    const [A, B, C] = tris[lo];
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const P = A.clone().addScaledVector(e1.subVectors(B, A), u).addScaledVector(e2.subVectors(C, A), v);
    if (clump(P.x, P.z) < -0.2 + rnd() * 0.6) continue;     // bosquetes, no una alfombra uniforme
    track.locate(P, loc);
    if (!loc.far && loc.dist < 34) continue;               // fuera del trazado y de los pilares
    P.dist = loc.far ? 1e4 : loc.dist; spots.push(P);
  }
  if (sitios) {
    // orilla: suelo cercano a la pista y no muy por debajo del tablero (lo que se ve pasar desde la carrera)
    const cum = []; let tot = 0; const cer = [];
    for (const t of tris) { const g = t[0].clone().add(t[1]).add(t[2]).divideScalar(3), lado = Math.max(t[0].distanceTo(t[1]), t[1].distanceTo(t[2]), t[2].distanceTo(t[0])); track.locate(g, loc); if (!loc.far && loc.dist > 130 + lado) continue; if (loc.far && lado < 60) continue; tot += e1.subVectors(t[1], t[0]).cross(e2.subVectors(t[2], t[0])).length() / 2; cum.push(tot); cer.push(t); }
    const orilla = [];
    for (let k = 0; k < 90000 && orilla.length < 26000 && cer.length; k++) {
      const r = rnd() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
      const [A, B, C] = cer[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const P = A.clone().addScaledVector(e1.subVectors(B, A), u).addScaledVector(e2.subVectors(C, A), v);
      track.locate(P, loc); if (loc.far || loc.dist < 21 || loc.dist > 120 || loc.deckY - P.y > 45 || P.y > loc.deckY + 60) continue;
      if (loc.dist < 34 && P.y > loc.deckY - 3) continue;  // nada que asome por encima del tablero junto al muro
      if (Math.sin(P.x * 0.05) * Math.sin(P.z * 0.06) + Math.sin((P.x - P.z) * 0.021) * 0.7 < -0.5 + rnd() * 0.7) continue;     // manchas
      orilla.push({ p: P, dist: loc.dist });
    }
    return { sitios: spots.map((p) => ({ p, dist: p.dist })), orilla, count: spots.length };
  }

  const group = new THREE.Group();
  const leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
  const bark = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.9 });
  const kinds = {
    cypress: { geo: new THREE.ConeGeometry(2.1, 17, 7).translate(0, 8.5, 0), mat: leaf, list: [] },
    pineTop: { geo: new THREE.SphereGeometry(1, 9, 5).scale(7.5, 2.6, 7.5).translate(0, 11, 0), mat: leaf, list: [] },
    trunk: { geo: new THREE.CylinderGeometry(0.45, 0.8, 11, 6).translate(0, 5.5, 0), mat: bark, list: [] },
    bush: { geo: new THREE.IcosahedronGeometry(3.4, 0).translate(0, 2.4, 0), mat: leaf, list: [] },
  };
  const greens = [0x2c5a26, 0x3e6b2a, 0x4f7d2e, 0x2f4f2a];
  const blooms = [0xd8338a, 0xf2c230, 0xe8563a, 0x9a6fd0, 0x3e7a2c, 0x5a8a34];
  const col = new THREE.Color();
  for (const P of spots) {
    const r = rnd(), s = 0.75 + rnd() * 0.6, rot = rnd() * Math.PI * 2;
    const m = new THREE.Matrix4().compose(P.clone().setY(P.y - 0.5), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, s * (0.85 + rnd() * 0.4), s));
    if (r < 0.42) kinds.cypress.list.push([m, col.setHex(greens[(rnd() * 2) | 0]).clone()]);
    else if (r < 0.72) { kinds.pineTop.list.push([m, col.setHex(greens[1 + ((rnd() * 3) | 0)]).clone()]); kinds.trunk.list.push([m, col.setHex(0xffffff).clone()]); }
    else kinds.bush.list.push([m, col.setHex(blooms[(rnd() * blooms.length) | 0]).clone()]);
  }
  for (const k of Object.values(kinds)) {
    if (!k.list.length) continue;
    const im = new THREE.InstancedMesh(k.geo, k.mat, k.list.length);
    k.list.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true;
    im.computeBoundingSphere(); im.userData.chunkInst = true;
    group.add(im);
  }
  parent.add(group);
  return { group, count: spots.length };
}

// ── ARCADIA ?ciudad2: pilones de la pista. Fuste marfil satinado, junta oscura al pie y anillos de luz cian cada 32 m
// (antes, postes color herrumbre que se leían como andamio). Los anillos solo en caras verticales; se apagan de lejos. ──
export function pylonMaterial(base) {
  const m = base.clone();
  m.map = null; m.metalnessMap = null; m.roughnessMap = null; m.normalMap = null;
  m.color.setRGB(0.86, 0.85, 0.81); m.metalness = 0.2; m.roughness = 0.42; m.emissive.setRGB(0, 0, 0);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPyW; varying vec3 vPyN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPyW = (modelMatrix * vec4(transformed, 1.0)).xyz; vPyN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPyW; varying vec3 vPyN;')
      .replace('void main() {', 'void main() {\n float pyRing = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float wall = 1.0 - smoothstep(0.4, 0.7, abs(normalize(vPyN).y));
        float fy = vPyW.y / 32.0, wy = fwidth(fy), f = abs(fract(fy) - 0.5) * 2.0;
        pyRing = wall * (smoothstep(0.955 - wy, 0.955 + wy, f)) * (1.0 - smoothstep(0.08, 0.25, wy));
        float seam = wall * smoothstep(0.88 - wy, 0.88 + wy, f) * (1.0 - pyRing);
        diffuseColor.rgb *= 1.0 - 0.35 * seam;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.21, 0.22), 1.0 - smoothstep(-44.0, -36.0, vPyW.y));   // junta oscura al pie
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.08, 0.09), pyRing); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.25, 1.6, 1.5) * pyRing;');
  };
  m.customProgramCacheKey = () => 'pylonArc1';
  return m;
}
