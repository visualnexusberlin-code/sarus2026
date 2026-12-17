// Salas tras el vidrio (dic. 2026; solo calidad completa): interior mapping compartido.
// Cada hueco de ventana abre una caja simulada (fondo, paredes, techo con luz, mobiliario, persiana); no añade geometría.
// Lo usan el muro cortina (landscape.js: curtainWall) y los casetones (facades.js: cofferPatch). HELIOPOLIS tiene su versión propia.
// Idea tomada de Prithvi-Web/cinematic-city-blender (MIT); shader escrito de nuevo para el juego.
import { LITE } from './quality.js';
export const CIUDAD2 = !LITE && typeof location !== 'undefined' && !new URLSearchParams(location.search).has('ciudad1');   // activo por defecto en calidad completa desde el 17-12-2026; ?ciudad1 = aspecto anterior, para comparar

// salaCaja: p = punto del vidrio en la sala (m: a lo ancho, altura); rw, ch = ancho y alto; rd = rayo (a lo ancho, arriba, hacia dentro)
// id = sala; devuelve el color de lo que se ve dentro, sin encender (multiplicar por el tono de la luz)
export const SALA_GLSL = /* glsl */`
  float saH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 salaCaja(vec2 p, float rw, float ch, vec3 rd, vec2 id) {
    float h2 = saH(id * 1.7 + 4.0), h3 = saH(id * 2.9 + 9.0), h4 = saH(id * 0.73 + 21.0), into = max(0.05, rd.z);
    float D = 3.2 + 3.0 * h4;
    float ta = (rd.x > 0.0 ? rw - p.x : p.x) / max(0.001, abs(rd.x)), tb = (rd.y > 0.0 ? ch * 0.97 - p.y : p.y - ch * 0.03) / max(0.001, abs(rd.y)), tc = D / into;
    float t = max(0.0, min(tc, min(ta, tb))); vec3 hp = vec3(p.x + rd.x * t, p.y + rd.y * t, into * t);
    float isB = step(tc, min(ta, tb)), isV = (1.0 - isB) * step(tb, ta), isS = 1.0 - isB - isV, floorF = isV * step(rd.y, 0.0), ceilF = isV - floorF;
    vec3 wallC = h2 < 0.45 ? vec3(0.52, 0.49, 0.44) : h2 < 0.7 ? vec3(0.4, 0.37, 0.33) : vec3(0.36, 0.38, 0.42);
    vec3 c = wallC * (isB * 0.95 + isS * 0.7) + floorF * vec3(0.19, 0.165, 0.14) + ceilF * vec3(0.5, 0.48, 0.45);
    c += ceilF * vec3(2.1, 2.0, 1.85) * step(abs(fract(hp.z * 0.45 + h3) - 0.5), 0.1);
    float cell = saH(vec2(floor(hp.x * 1.3), floor(h4 * 97.0)));
    c *= 1.0 - isB * 0.7 * step(hp.y, ch * (0.16 + 0.34 * cell)) * step(0.3, cell);
    c *= 1.0 - floorF * 0.55 * step(0.55, saH(floor(hp.xz * 1.1) + id));
    c *= 0.35 + 0.65 * exp(-hp.z * 0.2);
    return c;
  }
`;
