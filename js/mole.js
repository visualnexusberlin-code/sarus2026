// Mole (dic. 2026): megaestructura con rampa, a partir de la referencia de Dear. Cara frontal clara que recibe el sol, capilla hundida
// bajo una visera, cuerpo oscuro que se pierde detrás, plataformas en voladizo y una rampa que baja hasta el desierto.
// Frente hacia +z local; la rampa baja hacia −x. El detalle menudo es el grabado de grabado.js; los cantos llevan piezas sueltas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loft } from './luna_piezas.js';
import { conGrabado } from './grabado.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function buildMole(world, own, { x, z, y, ry, s = 1, seed = 7, claro = 0xc6b9a2, oscuro = 0x3b322b, ventana = 'vec3(1.0, 0.6, 0.28)' }) {
  let a = seed * 7919; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, R = (p, q) => p + (q - p) * r();
  const L = { claro: [], oscuro: [], luz: [] }, put = (k, g) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); L[k].push(g); };
  // losa: polígono convexo en x,y (antihorario) entre dos cotas de z; e: encogimiento de la cara de atrás
  const losa = (k, P, z0, z1, e = 0) => { const cx = P.reduce((q, p) => q + p[0], 0) / P.length, b = P.map(([px, py]) => V(px + (cx - px) * e, py * (1 - e * 0.3), z0)), f = P.map(([px, py]) => V(px, py, z1)); put(k, loft([b, f], 60)); };
  const box = (k, x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); put(k, g); };
  // costra: piezas que rompen una cara frontal (rectángulo) o un canto
  const costra = (k, x0, y0, x1, y1, zf, n, d = 10, big = 26) => { for (let i = 0; i < n; i++) { const w = R(3, big), h = R(4, big * 1.7), px = R(x0, x1 - w * 0.5), py = R(y0, y1 - h * 0.5); box(k, px, py, zf - 3, px + w, Math.min(py + h, y1 + 6), zf + R(1.5, d)); } };
  const canto = (k, p, q, n, w = 14, zf = 0, dz = 60) => { for (let i = 0; i < n; i++) { const t = r(), px = p[0] + (q[0] - p[0]) * t, py = p[1] + (q[1] - p[1]) * t, e = R(4, w), h = R(6, w * 2.6); box(k, px - e, py - h / 2, zf + R(-dz, 0), px + e, py + h / 2, zf + R(4, 16)); } };

  // cuerpo oscuro y sus hombros
  losa('oscuro', [[-62, 140], [560, 140], [566, 400], [350, 760], [140, 985], [-62, 985]], -540, -14, 0.1);
  losa('oscuro', [[120, 140], [640, 140], [640, 300], [420, 560], [120, 640]], -430, 4);
  losa('oscuro', [[300, 140], [760, 140], [760, 232], [560, 330], [300, 350]], -620, -40);
  costra('oscuro', 150, 200, 520, 420, 4, 70, 14, 44); costra('oscuro', 90, 430, 300, 760, -12, 46, 14, 38); costra('oscuro', 440, 150, 740, 230, -38, 40, 16, 34);
  for (let i = 0; i < 6; i++) { const px = 130 + i * 62, t = 560 - i * 52; box('oscuro', px, 150, 2, px + R(7, 13), t, R(12, 24)); }      // nervios del costado
  // marco claro: jambas, visera, fuste alto
  losa('claro', [[-74, 150], [-18, 150], [-18, 440], [-60, 468], [-96, 430], [-84, 290]], -60, 46);
  losa('claro', [[72, 150], [206, 150], [214, 236], [176, 300], [72, 420]], -50, 52); losa('claro', [[72, 300], [150, 300], [112, 430], [72, 470]], -50, 60); losa('claro', [[176, 150], [246, 150], [246, 206], [206, 250], [176, 260]], -60, 30);
  losa('claro', [[-112, 452], [96, 452], [128, 486], [118, 560], [60, 592], [-92, 592], [-118, 556]], -40, 118); losa('claro', [[-100, 440], [60, 440], [60, 456], [-104, 456]], -40, 92);
  losa('oscuro', [[-88, 428], [84, 428], [84, 442], [-88, 442]], -40, 74);
  losa('claro', [[-88, 590], [-34, 590], [-34, 968], [-70, 990], [-88, 968]], -30, 70); losa('claro', [[22, 590], [82, 590], [74, 800], [66, 1006], [22, 1006]], -30, 78); losa('claro', [[-96, 972], [78, 984], [78, 1012], [-84, 1002]], -60, 62);
  losa('oscuro', [[-36, 590], [24, 590], [24, 990], [-36, 990]], -40, 14); for (let i = 0; i < 7; i++) box('oscuro', -32 + i * 8, 596, 12, -28 + i * 8, R(820, 985), R(18, 40)); for (let i = 0; i < 12; i++) box('claro', -34, 620 + i * 29, 14, 22, 623 + i * 29, 30);
  // capilla hundida bajo la visera
  losa('oscuro', [[-20, 150], [74, 150], [74, 446], [-20, 446]], -120, -70); for (let i = 0; i < 26; i++) { const w = R(6, 26), px = R(-18, 60), py = R(160, 400); box(r() > 0.7 ? 'claro' : 'oscuro', px, py, -72, px + w, py + R(12, 90), R(-60, -14)); } for (let i = 0; i < 10; i++) box('oscuro', -18, 176 + i * 25, -66, 72, 179 + i * 25, -20);
  costra('claro', -84, 160, -24, 430, 46, 34, 9, 20); costra('claro', 76, 160, 200, 290, 52, 44, 11, 24); costra('claro', 76, 300, 130, 420, 60, 14, 8, 16); costra('claro', -104, 460, 108, 585, 118, 60, 12, 26); costra('claro', -86, 600, -38, 960, 70, 36, 9, 16); costra('claro', 26, 600, 64, 990, 78, 34, 9, 16);
  canto('claro', [-86, 290], [-96, 430], 10, 10, 30); canto('claro', [-116, 470], [-100, 590], 14, 11, 100, 120); canto('claro', [-88, 600], [-88, 980], 26, 8, 60, 70); canto('claro', [80, 600], [70, 1000], 26, 8, 66, 70); canto('claro', [212, 180], [120, 440], 24, 13, 48); canto('oscuro', [566, 400], [140, 985], 44, 17, -20, 420);
  for (let i = 0; i < 9; i++) { const px = R(-70, 60), h = R(20, 90); box('oscuro', px, 1000, R(-60, 0), px + R(2, 6), 1000 + h, R(2, 10)); }
  // zócalo, ala derecha con balcones y pilas inclinadas
  losa('oscuro', [[-150, 96], [260, 96], [260, 152], [-150, 152]], -430, 84); losa('claro', [[-150, 146], [250, 146], [250, 158], [-150, 158]], 80, 94); costra('claro', -30, 152, 72, 196, 70, 18, 14, 16);
  losa('oscuro', [[240, 100], [1060, 112], [1060, 176], [240, 176]], -420, -10); losa('claro', [[240, 172], [1060, 172], [1060, 182], [240, 186]], -16, 2); losa('claro', [[250, 128], [1060, 132], [1060, 138], [250, 136]], -12, 0); for (let i = 0; i < 60; i++) { const px = R(250, 1040); box(r() > 0.6 ? 'claro' : 'oscuro', px, 150, -10, px + R(3, 12), R(160, 182), R(-4, 5)); }
  for (const [p, q, w, k] of [[300, 400, 60, 'oscuro'], [380, 300, 26, 'claro'], [620, 720, 58, 'oscuro'], [760, 660, 24, 'claro'], [960, 1010, 62, 'oscuro'], [150, 205, 64, 'oscuro'], [-60, -110, 60, 'oscuro']]) losa(k, [[p - w * 1.1, -330], [p + w * 1.1, -330], [q + w * 0.8, 112], [q - w * 0.8, 112]], -320, -50);
  // rampa con pretiles, caseta de control y puntales
  const yR = (px) => 6 + 150 * (px + 900) / 760; losa('oscuro', [[-960, -330], [-700, -330], [-140, 92], [-140, 152], [-900, 4], [-960, -10]], -66, 66); for (const z0 of [-80, 64]) losa('claro', [[-960, -14], [-900, -2], [-140, 148], [-140, 166], [-900, 16], [-960, 4]], z0, z0 + 16);
  for (let i = 0; i < 26; i++) { const px = -900 + i * 29; box('oscuro', px, yR(px) - 30 - R(0, 22), 60, px + R(6, 16), yR(px) - 8, R(84, 92)); } for (const px of [-640, -470, -300]) losa('oscuro', [[px - 40, -330], [px + 40, -330], [px + 70, yR(px) - 34], [px + 12, yR(px) - 46]], -50, 50);
  { const b = yR(-380); for (const z0 of [-62, 34]) box('claro', -420, b - 16, z0, -340, b + 46, z0 + 28); box('oscuro', -416, b - 10, -40, -346, b + 34, 40); losa('claro', [[-432, b + 40], [-328, b + 52], [-340, b + 66], [-424, b + 60]], -68, 70); costra('claro', -420, b - 10, -344, b + 44, 62, 12, 7, 12); }
  // plataformas en voladizo a la izquierda
  losa('oscuro', [[-430, 236], [-70, 196], [-70, 252], [-380, 268], [-440, 252]], -170, 24); losa('claro', [[-436, 250], [-70, 248], [-70, 256], [-384, 272]], 20, 30); for (let i = 0; i < 34; i++) { const px = R(-420, -90); box('oscuro', px, 222 - R(0, 40) + (px + 250) * -0.05, R(-150, 0), px + R(4, 26), 246, R(4, 26)); } for (let i = 0; i < 12; i++) { const px = R(-390, -110); box(r() > 0.5 ? 'claro' : 'oscuro', px, 260, R(-120, 0), px + R(8, 30), 262 + R(6, 26), R(2, 20)); }
  losa('claro', [[-196, 318], [-78, 306], [-78, 350], [-186, 356]], -60, 40); losa('oscuro', [[-164, 270], [-78, 270], [-78, 320], [-150, 320]], -60, 26); losa('claro', [[-160, 362], [-82, 356], [-82, 398], [-150, 396]], -40, 34); costra('claro', -186, 312, -90, 350, 40, 12, 8, 12);
  // cúpulas y luces
  for (const [px, py, pz, q] of [[300, 420, 30, 30], [372, 330, 34, 18], [-250, 276, -20, 12]]) { const g = new THREE.SphereGeometry(q, 18, 12); g.translate(px, py, pz); put('claro', g); }
  for (let i = 0; i < 46; i++) { const px = R(180, 1030), py = [168, 144, 236, 300][i % 4] + R(-3, 3); if (py > 200 && px > 520) continue; box('luz', px, py, py > 200 ? 18 : -2, px + R(3, 14), py + 2.4, py > 200 ? 21 : 3); } for (const px of [-860, -700, -540, -220]) box('luz', px, yR(px) + 12, 80, px + 3, yR(px) + 17, 83); for (const [px, py, pz] of [[-60, 1000, 60], [50, 1014, 70], [-434, 262, 20], [1056, 188, 0], [-114, 560, 116]]) box('luz', px - 2.5, py, pz, px + 2.5, py + 7, pz + 5);

  const p = '(abs(gn.y) > 0.75 ? vGrW.xz : abs(gn.x) > abs(gn.z) ? vGrW.zy : vGrW.xy) * 0.3', M = {
    claro: conGrabado(new THREE.MeshStandardMaterial({ color: claro, roughness: 0.92, metalness: 0 }), { p, prof: 2.4, tono: [0.3, 1.75], k: 0, emb: 0 }),
    oscuro: conGrabado(new THREE.MeshStandardMaterial({ color: oscuro, roughness: 0.95, metalness: 0 }), { p, prof: 2.2, tono: [0.25, 2.2], k: 0, emb: 1.1 }),
    luz: new THREE.MeshStandardMaterial({ color: 0x201008, emissive: 0xff9a4a, emissiveIntensity: 5 }) };
  const G = new THREE.Group(); G.name = 'MOLE'; G.position.set(x, y, z); G.rotation.y = ry; G.scale.setScalar(s); let n = 0;
  for (const [k, l] of Object.entries(L)) { const g = mergeGeometries(l, false); l.forEach((q) => q.dispose()); n += g.index.count / 3; const m = new THREE.Mesh(g, M[k]); m.name = 'MOLE | ' + k; m.userData.detailed = true; M[k].userData.detailed = true; G.add(m); own.push(g, M[k]); }
  world.add(G); console.info(`[SRS] mole: ${Math.round(n / 1000)}k triángulos`); return G;
}
