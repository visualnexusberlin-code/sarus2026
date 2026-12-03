// Complejo de boxes y tribuna de la recta de salida, compartido por las fases exteriores (TRITON, PLUTO…).
// Garajes con interior encendido y puertas a medio subir, voladizo sobre el carril, planta de control con vidrio
// inclinado, radiadores, antenas con baliza, torre de escalera; torre de control junto a la meta; tribuna con
// filas de luz y marquesina volada. Solo empuja geometrías a las listas de cada papel (el circuito las funde).
import * as THREE from 'three';

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

// A: { mass, bay, door, sign, steel, hab, glass, rad, blink, hazard, step, seat } → listas de geometrías
export function buildPitComplex(hframe, L, A) {
  const sA = L - 520, sB = L - 120;
  // caja con desplazamiento a lo largo de la recta (z) y giro opcional alrededor de la tangente
  const hb = (g, x, y, z, w, hh, d, list, rotZ = 0) => {
    const bx = new THREE.BoxGeometry(w, hh, d); if (rotZ) bx.rotateZ(rotZ);
    bx.applyMatrix4(new THREE.Matrix4().makeBasis(g.rH, new THREE.Vector3(0, 1, 0), g.tH));
    bx.translate(g.p.x + g.rH.x * x + g.tH.x * z, g.p.y + y, g.p.z + g.rH.z * x + g.tH.z * z); list.push(bx); return bx;
  };
  // boxes: garajes abajo (interior cálido, puertas a medio subir), voladizo, planta de control con vidrio inclinado, radiadores
  let mi = 0;
  for (let q = sA; q < sB; q += 40, mi++) {
    const g = hframe(q);
    hb(g, -47, 4, 0, 16, 10, 40.5, A.mass);                                   // masa trasera de la planta baja
    for (const zb of [-13.4, 0, 13.4]) {
      hb(g, -38.85, 3.6, zb, 0.2, 6.4, 11, A.bay);                           // fondo del garaje encendido
      const up = 0.35 + 0.5 * h2(q, zb);                                          // puerta subida a distintas alturas
      hb(g, -34.2, 8.6 - up * 2.4, zb, 0.4, 2.8 + (1 - up) * 3.2, 12.2, A.door);
      hb(g, -33.45, 9.55, zb, 0.15, 0.35, 9, A.sign);                          // rótulo de la escudería
    }
    for (const zc of [-20, -6.7, 6.7, 20]) hb(g, -33.7, 4.5, zc, 1.4, 11, 1.6, A.steel);
    hb(g, -42, 10.4, 0, 26, 1.2, 40.5, A.steel);                               // voladizo sobre el carril de boxes
    hb(g, -45.5, 15, 0, 17, 8, 40.5, A.hab);                                   // planta de control
    hb(g, -36.4, 15, 0, 0.5, 8.4, 40.5, A.glass, -0.28);                       // vidrio inclinado hacia la pista
    hb(g, -35.6, 11.3, 0, 0.3, 0.3, 40, A.sign);
    hb(g, -45.5, 19.6, 0, 18.5, 1.2, 41, A.steel);
    if (mi % 2 === 0) for (let k = 0; k < 5; k++) hb(g, -52 + k * 3, 23.4, -8, 0.3, 6.4, 16, A.rad);   // radiadores
    if (mi % 3 === 1) { hb(g, -50, 31, 12, 0.6, 22, 0.6, A.steel); hb(g, -50, 42.6, 12, 1.2, 1.2, 1.2, A.blink); }
    if (mi % 4 === 2) { hb(g, -54.6, 10, -19, 3.4, 20, 3.4, A.hab); hb(g, -54.6, 20.5, -19, 3.8, 1, 3.8, A.hazard); }   // torre de escalera
  }
  // torre de control junto a la meta, tras los boxes
  { const g = hframe(L - 150);
    hb(g, -64, 30, 0, 10, 62, 10, A.hab);
    hb(g, -60, 64, 0, 24, 8, 18, A.glass); hb(g, -60, 68.6, 0, 26, 1.4, 20, A.steel); hb(g, -60, 59.7, 0, 25, 0.6, 19, A.steel);
    hb(g, -64, 76, 0, 0.8, 14, 0.8, A.steel); hb(g, -64, 83.6, 0, 1.6, 1.6, 1.6, A.blink);
    hb(g, -52, 61, 0, 2, 3.4, 22, A.hazard); }
  // tribuna enfrente: gradas con filas de luz, marquesina volada sobre pilares con banda fría y faja de aviso
  for (let q = sA + 80; q < sB - 40; q += 40) {
    const g = hframe(q);
    for (let k = 0; k < 6; k++) { hb(g, 34 + k * 3.5, 1.5 + k * 2.2, 0, 3.5, 3 + k * 4.4, 40.5, A.step); if (k % 2 === 0) hb(g, 32.3 + k * 3.5, 2.8 + 4.4 * k, 0, 0.2, 0.25, 39, A.seat); }
    for (const zc of [-18, 18]) hb(g, 56.5, 17, zc, 1.4, 34, 1.4, A.steel);
    hb(g, 44.5, 33.5, 0, 25, 1, 40.5, A.steel, -0.1);
    hb(g, 32.4, 32.1, 0, 0.4, 1.6, 40.5, A.hazard);
    hb(g, 57.6, 13, 0, 1, 26, 40.5, A.hab);                                    // muro trasero
  }
}
