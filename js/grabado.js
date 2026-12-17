// Grabado (dic. 2026): relieve industrial menudo para muros interiores, a partir de la referencia de Dear (nave infinita de detalle fino).
// Un lienzo guarda la altura (R), el tono de la junta o del hueco (G) y las brasas (B): bandas que corren a lo largo de la galería,
// bloques anidados, ranuras y costillas. El shader lo usa para desplazar el dibujo (paralaje), torcer la normal y oscurecer los huecos;
// con mipmaps, de lejos se funde en una trama de líneas que fugan. La luz del fondo es un brillo rasante que crece con la distancia.
import * as THREE from 'three';

export const GRAB = { S: 96, U: 72 };                             // metros que cubre una tesela: a lo largo × en altura
let tex = null;
export function grabadoTexture() {
  if (tex) return tex;
  const N = 2048, c = document.createElement('canvas'); c.width = c.height = N; const C = c.getContext('2d');
  let a = 8111; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, R = (p, q) => p + (q - p) * r();
  const fill = (h, t, b = 0) => { C.fillStyle = `rgb(${Math.max(0, Math.min(255, h | 0))},${Math.max(0, Math.min(255, t | 0))},${b | 0})`; };
  const rect = (x, y, w, h) => { C.fillRect(x, y, w, h); if (x + w > N) C.fillRect(x - N, y, w, h); if (x < 0) C.fillRect(x + N, y, w, h); };
  const M = N / GRAB.S, MU = N / GRAB.U;
  fill(70, 60); C.fillRect(0, 0, N, N);
  // bloque con su junta: hueco oscuro alrededor, cara a su altura, y dentro otros más pequeños
  const block = (x, y, w, h, hh, lv) => {
    fill(hh - 46, 26); rect(x, y, w, h); const g = Math.max(1.5, Math.min(w, h) * 0.035); fill(hh, R(120, 190)); rect(x + g, y + g, w - g * 2, h - g * 2);
    fill(hh + 10, 232); rect(x + g, y + g, w - g * 2, Math.max(1, g * 0.7));                                                       // arista de arriba, con luz
    if (lv <= 0 || w < 18 || h < 12) return; const k = r(), X = x + g * 2.5, Y = y + g * 2.5, W = w - g * 5, H = h - g * 5;
    if (k < 0.2) { const n = Math.max(3, Math.round(W / R(7, 16))); for (let i = 0; i < n; i++) { fill(hh + (i % 2 ? 26 : -34), i % 2 ? 200 : 48); rect(X + W * i / n, Y, W / n * 0.8, H); } }           // costillas
    else if (k < 0.38) { const n = Math.max(2, Math.round(H / R(6, 12))); for (let i = 0; i < n; i++) { fill(hh - 40, 34); rect(X, Y + H * i / n, W * R(0.5, 1), Math.max(2, H / n * 0.42)); } }          // ranuras
    else if (k < 0.86) { let q = X; while (q < X + W - 6) { const ww = Math.min(R(0.12, 0.6) * Math.max(W, 40), X + W - q); let v = Y; while (v < Y + H - 5) { const vv = Math.min(R(0.25, 0.9) * H, Y + H - v); if (r() > 0.16) block(q, v, ww, vv, hh + R(-44, 46), lv - 1); v += vv; } q += ww; } }
    else if (k < 0.93) { fill(hh - 70, 14); rect(X, Y, W, H); for (let i = 0; i < 3; i++) { fill(hh - 30, 90); rect(X + R(0, W * 0.8), Y, Math.max(2, W * 0.06), H); } if (r() > 0.45) { fill(hh - 66, 60, R(120, 255)); rect(X + W * 0.1, Y + H * 0.68, W * R(0.3, 0.8), Math.max(2, H * 0.14)); } }   // nicho, a veces con brasa
  };
  // bandas a lo largo
  let y = 0; while (y < N) {
    const bh = Math.min(R(1.6, 8.5) * MU, N - y), base = R(84, 176), thin = bh < 3 * MU; fill(base - 60, 18); C.fillRect(0, y, N, bh); let x = R(-6, 6) * M, x0 = x;
    while (x < x0 + N - 4) { const w = Math.min((thin ? R(6, 30) : R(2.4, 15)) * M, x0 + N - x); block(x, y + 2, w, bh - 4, base + R(-26, 26), thin ? 1 : 3); x += w; }
    if (r() < 0.5) { fill(base - 64, 10); C.fillRect(0, y + bh * R(0.3, 0.8), N, R(0.16, 0.5) * MU); }                                    // canaleta corrida
    if (r() < 0.45) { const yy = y + bh * R(0.1, 0.8), hh = R(0.3, 0.9) * MU; for (let i = 0; i < 4; i++) { fill(base + [10, 46, 58, 24][i], [90, 180, 210, 110][i]); C.fillRect(0, yy + hh * i / 4, N, hh / 4 + 1); } for (let q = 0; q < N; q += R(3, 8) * M) { fill(base + 66, 70); C.fillRect(q, yy - 2, 5, hh + 4); } }   // tubo corrido con abrazaderas
    y += bh;
  }
  for (let k = 0; k < 190; k++) { fill(R(60, 120), 40, R(90, 255)); C.fillRect(R(0, N), R(0, N), R(3, 34), R(2, 4)); }                          // brasas sueltas
  tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 12; tex.colorSpace = THREE.NoColorSpace; tex.name = 'grabado';
  return tex;
}

// Funciones del shader. Necesita `uniform sampler2D uGrab` y cameraPosition; p = (a lo largo, altura) en metros.
export const GRAB_GLSL = /* glsl */`
  uniform sampler2D uGrab; vec3 grT, grB, grN; vec2 grS = vec2(0.0); float grTone = 0.5, grEmb = 0.0, grGraz = 0.0, grDist = 0.0, grOk = 0.0;
  // W: posición; n: normal geométrica (mundo); prof: relieve en metros
  void grabado(vec2 p, vec3 W, vec3 n, float prof) {
    const vec2 K = vec2(${(1 / GRAB.S).toFixed(6)}, ${(1 / GRAB.U).toFixed(6)});
    vec3 dx = dFdx(W), dy = dFdy(W); vec2 ux = dFdx(p), uy = dFdy(p); float det = ux.x * uy.y - ux.y * uy.x;
    grDist = distance(cameraPosition, W); vec3 v = (cameraPosition - W) / max(grDist, 0.01); if (dot(n, v) < 0.0) n = -n; grN = n; grGraz = 1.0 - max(0.0, dot(n, v));
    vec2 gx = ux * K, gy = uy * K; if (abs(det) < 1e-7) { vec3 t0 = textureGrad(uGrab, p * K, gx, gy).rgb; grTone = t0.g; return; }
    grT = normalize((dx * uy.y - dy * ux.y) / det); grB = normalize((dy * ux.x - dx * uy.x) / det); grOk = 1.0;
    vec2 off = vec2(dot(v, grT), dot(v, grB)) / max(0.3, dot(v, n)) * prof; off *= min(1.0, 5.0 / max(length(off), 0.01)) * smoothstep(420.0, 60.0, grDist);
    float h = textureGrad(uGrab, p * K, gx, gy).r; vec2 q = p + off * (h - 0.55); h = textureGrad(uGrab, q * K, gx, gy).r; q = p + off * (h - 0.55);
    vec3 t = textureGrad(uGrab, q * K, gx, gy).rgb, m = textureGrad(uGrab, q * K * 4.0 + 0.37, gx * 4.0, gy * 4.0).rgb; float e = max(0.1, length(ux + uy) * 0.5), near = smoothstep(160.0, 20.0, grDist);
    grS = vec2(textureGrad(uGrab, (q + vec2(e, 0.0)) * K, gx, gy).r - t.r, textureGrad(uGrab, (q + vec2(0.0, e)) * K, gx, gy).r - t.r) * prof / e;
    grTone = t.g * mix(1.0, 0.55 + 0.75 * m.g, near); grEmb = t.b * smoothstep(0.2, 0.45, t.b);
  }
  vec3 grabNormal(vec3 nv) { if (grOk < 0.5) return nv; return normalize(nv - (viewMatrix * vec4(grT * grS.x + grB * grS.y, 0.0)).xyz * 0.9); }
  // luz del fondo: brillo rasante sobre caras y aristas, y velo que aclara lo lejano
  vec3 grabFuga(vec3 col, float k) { float far = smoothstep(20.0, 480.0, grDist), nuc = smoothstep(420.0, 1500.0, grDist), g = pow(grGraz, 2.4), t2 = grTone * grTone;
    return col * ((0.1 + 0.9 * far) * g * (0.1 + 2.2 * t2) * 0.75 + far * far * (0.1 + 0.5 * grTone) * 0.5 + nuc * nuc * 1.1) * k; }
`;

// Añade el grabado a un material estándar que ya tiene su propio shader. p: expresión GLSL (a lo largo, altura) en metros;
// brasa: color GLSL de las luces menudas; tono: [mínimo, máximo] que multiplica el color; fuga: color GLSL de la luz del fondo; si: condición GLSL (0…1) donde se aplica
export function conGrabado(m, { p, prof = 1.2, tono = [0.2, 1.8], fuga = 'vec3(0.34, 0.72, 0.64)', k = 1, emb = 1, si = '1.0', brasa = 'vec3(1.0, 0.42, 0.12)' }) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r); sh.uniforms.uGrab = { value: grabadoTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 gw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          gw = instanceMatrix * gw;
        #endif
        vGrW = (modelMatrix * gw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGrW; float grSi = 0.0; vec3 grLuz = vec3(0.0);\n${GRAB_GLSL}`)
      .replace('#include <roughnessmap_fragment>', `{ grSi = ${si}; vec3 gn = normalize(cross(dFdx(vGrW), dFdy(vGrW))); grabado(${p}, vGrW, gn, ${prof.toFixed(2)}); grS *= grSi;
          diffuseColor.rgb *= mix(1.0, mix(${tono[0].toFixed(2)}, ${tono[1].toFixed(2)}, grTone * grTone * 0.9 + grTone * 0.25), grSi); grLuz = (grabFuga(${fuga}, ${k.toFixed(2)}) + ${brasa} * grEmb * ${emb.toFixed(2)}) * grSi; }
        #include <roughnessmap_fragment>`)
      .replace('#include <clearcoat_normal_fragment_begin>', 'normal = grabNormal(normal);\n#include <clearcoat_normal_fragment_begin>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += grLuz;');
  };
  m.customProgramCacheKey = () => key() + '|grab' + p + prof + tono + fuga + k + emb + si + brasa;
  return m;
}
