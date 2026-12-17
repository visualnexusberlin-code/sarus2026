// Fachadas futuristas: casetones en relieve (op-art: retícula que se subdivide por zonas, biseles asimétricos
// que dan profundidad oblicua). El relieve perturba la normal, así que la luz real lo modela; el fondo de cada
// casetón puede encenderse como ventana.
//
// cofferPatch(shader, opts) modifica un MeshStandardMaterial en onBeforeCompile:
//   opts.cell      tamaño base del casetón (m)
//   opts.levels    nº de subdivisiones por zonas (1 = retícula uniforme)
//   opts.zone      tamaño de zona (m) en la que cambia la subdivisión
//   opts.depth     intensidad del relieve (0–1.5)
//   opts.recess    oscurecido del fondo (0–1)
//   opts.windows   { lit: fracción encendida, warm: [r,g,b], cool: [r,g,b], k: intensidad } | null
//   opts.roofs     también en caras horizontales
//   opts.salas     { glass: [r,g,b], lit, warm, cool, blue, k, dark }: el fondo del casetón es vidrio con una sala detrás (solo ?ciudad2, salas.js)
//                  along: m por unidad de uv.y: en piezas barridas con curva, el dibujo sigue el recorrido (sin él, la trama se comba)
import { CIUDAD2, SALA_GLSL } from './salas.js';
const f = (v) => (+v).toFixed(4);
const v3 = (a) => `vec3(${a.map(f).join(', ')})`;

export const COFFER_GLSL = /* glsl */`
  float cfh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // devuelve: xy = inclinación del bisel (T, B), z = fondo (0/1), w = marco (0/1); id de celda en cid
  vec4 coffer(vec2 p, float cell, out vec2 cid, out vec2 q) {
    vec2 g = p / cell; cid = floor(g); q = fract(g);
    float m = 0.07;                                  // marco
    float bl = 0.26, bt = 0.22, br = 0.06, bb = 0.07;  // biseles asimétricos: profundidad oblicua
    float dl = q.x - m, dr = 1.0 - m - q.x, db = q.y - m, dt = 1.0 - m - q.y;
    float frame = step(min(min(dl, dr), min(db, dt)), 0.0);
    vec2 s = vec2(0.0); float inner = 0.0;
    if (frame < 0.5) {
      float el = dl / bl, er = dr / br, eb = db / bb, et = dt / bt;
      float e = min(min(el, er), min(eb, et));
      if (e >= 1.0) inner = 1.0;
      else if (e == el) s = vec2(1.0, 0.0);
      else if (e == er) s = vec2(-1.0, 0.0);
      else if (e == eb) s = vec2(0.0, 1.0);
      else s = vec2(0.0, -1.0);
    }
    return vec4(s, inner, frame);
  }
`;

export function cofferPatch(sh, o = {}) {
  const cell = o.cell ?? 4, levels = o.levels ?? 3, zone = o.zone ?? 48, depth = o.depth ?? 0.9, recess = o.recess ?? 0.35;
  const W = o.windows, S = CIUDAD2 ? o.salas : null;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vCfW; varying vec3 vCfN;' + (S?.along ? ' varying float vCfA;' : ''))
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCfW = (modelMatrix * vec4(transformed, 1.0)).xyz; vCfN = normalize(mat3(modelMatrix) * objectNormal);' + (S?.along ? ` vCfA = uv.y * ${f(S.along)};` : ''));
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vCfW; varying vec3 vCfN;${S?.along ? ' varying float vCfA;' : ''}\n${COFFER_GLSL}${S ? SALA_GLSL : ''}`)
    .replace('void main() {', 'void main() {\n  vec4 cf = vec4(0.0); vec2 cfId = vec2(0.0), cfQ = vec2(0.0); vec3 cfT = vec3(1.0, 0.0, 0.0), cfB = vec3(0.0, 1.0, 0.0); float cfOn = 0.0, cfPane = 0.0; vec3 cfRoom = vec3(0.0);')
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 Nw = normalize(vCfN);
        bool wall = abs(Nw.y) < 0.45;
        if (wall || ${o.roofs ? 'true' : 'false'}) {
          vec2 p;
          if (wall) { cfT = normalize(cross(vec3(0.0, 1.0, 0.0), Nw)); cfB = vec3(0.0, 1.0, 0.0); p = vec2(${S?.along ? 'vCfA' : 'dot(vCfW, cfT)'}, vCfW.y); }
          else { cfT = vec3(1.0, 0.0, 0.0); cfB = vec3(0.0, 0.0, -1.0); p = vec2(vCfW.x, -vCfW.z); }
          // subdivisión por zonas (la retícula se densifica a saltos, como en el grabado op-art)
          vec2 zc = floor(p / ${f(zone)});
          float lv = floor(cfh(zc + 3.7) * ${f(levels)});
          float c = ${f(cell)} / pow(2.0, lv);
          cf = coffer(p, c, cfId, cfQ);
          cf *= clamp(1.0 - max(fwidth(p.x), fwidth(p.y)) / c * 2.2, 0.0, 1.0);   // de lejos, el casetón se funde en su media (sin grano)
          cfId += zc * 97.0;
          float shade = 1.0 + 0.06 * cf.x + 0.05 * cf.y;
          diffuseColor.rgb *= mix(1.0, 0.82 + 0.3 * cfh(zc), 0.5);              // tono por zona
          diffuseColor.rgb *= (1.0 - cf.z * ${f(recess)}) * (1.0 + cf.w * 0.12) * shade;
          ${W ? `cfOn = cf.z * step(${f(1 - W.lit)}, cfh(cfId + 0.31)) * step(0.36, cfQ.y) * step(cfQ.y, 0.5) * step(0.36, cfQ.x) * step(cfQ.x, 0.9);` : ''}
          ${S ? `if (wall) {   // vidrio en el fondo del casetón, con su sala; el relieve y el color de la piedra no cambian
            vec3 rdw = normalize(vCfW - cameraPosition), rd = vec3(dot(rdw, cfT), rdw.y, max(0.05, -dot(rdw, Nw)));
            vec2 bl = floor(vCfW.xz / 90.0) + floor(Nw.xz * 5.0), id = cfId + bl * 13.0;
            float v = clamp((cfQ.y - 0.14) / 0.57, 0.0, 1.0), h0 = cfh(id + 0.31), h3 = cfh(id * 2.9 + 9.0), casa = cfh(bl + 31.0);
            vec3 c2 = salaCaja(clamp(cfQ, 0.04, 0.96) * c, c, c, rd, id);
            c2 = mix(c2, vec3(0.27, 0.25, 0.22) * (0.75 + 0.25 * step(0.5, fract(cfQ.y * c * 5.0))), step(1.0 - (h3 > 0.55 ? (h3 - 0.55) * 1.4 : 0.0), v));
            float ocu = casa < ${f(S.dark)} ? 0.04 : ${f(S.lit)} * (0.5 + cfh(bl + 13.0));
            float on = step(1.0 - ocu * (0.3 + 1.4 * step(0.5, cfh(floor(cfId / vec2(5.0, 3.0)) + bl))), h0);
            float tk = mix(cfh(id * 1.9), casa, 0.4);
            vec3 tone = tk < 0.55 ? ${v3(S.warm)} : tk < 0.94 ? ${v3(S.cool)} : ${v3(S.blue)};
            float mull = 1.0 - smoothstep(0.012, 0.012 + fwidth(cfQ.x), abs(cfQ.x - 0.6));
            cfPane = cf.z * (1.0 - mull * 0.8);
            diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(S.glass)}, 0.26 * clamp(max(fwidth(p.x), fwidth(p.y)) / c * 2.2, 0.0, 1.0));   // de lejos, la media incluye el vidrio oscuro
            float corte = 1.0 - smoothstep(0.1, 0.34, 0.71 - cfQ.y);                                   // sombra del dintel sobre el vidrio
            diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(S.glass)} * (1.0 - 0.6 * corte) + c2 * 0.05, cfPane);
            cfRoom = c2 * tone * on * (0.6 + 0.7 * cfh(id * 2.3)) * cfPane * ${f(S.k)};
            cfOn = 0.0;
          }` : ''}
        }
      }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (dot(cf.xy, cf.xy) > 0.0) {
        vec3 nw = normalize(vCfN + (cfT * cf.x + cfB * cf.y) * ${f(depth)});
        normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
      }`);
  if (W) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += mix(${v3(W.warm)}, ${v3(W.cool)}, cfh(cfId * 1.7)) * cfOn * ${f(W.k)} * (0.6 + 0.4 * cfh(cfId * 2.3));`);
  if (S) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += cfRoom;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.12, cfPane);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.0, cfPane);')
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance *= mix(1.0, ${f(S.env ?? 0.3)}, cfPane);      // el vidrio no devuelve todo el cielo: se lee oscuro
      #endif`);
}

export function cofferKey(o) { return 'cof' + JSON.stringify(o); }
