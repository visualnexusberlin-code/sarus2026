// Complejo de boxes y tribuna de la recta de salida, compartido por las fases exteriores (TRITON, PLUTO…).
// (dic. 2026, Dear: «muy básico y aburrido») Arquitectura en sección, no cajas apiladas:
//  · boxes: garajes con interior encendido y puertas a medio subir; encima, un volumen de control VOLADO sobre el carril
//    (sección en cuña, vidrio inclinado), cubierta en diente de sierra con lucernarios, ala fina sobre el carril de boxes
//    sostenida por puntales inclinados, núcleos de servicio cilíndricos, depósitos tumbados en cunas, radiadores;
//  · torre de control: fuste cilíndrico, cabina troncocónica volada con anillo y antena;
//  · pasarela en celosía sobre la recta, de los boxes a la tribuna;
//  · tribuna: gradas con respaldos por tramos y vomitorios, cubierta curva sobre cerchas en voladizo con tirantes,
//    fachada trasera con aletas de fondo variable.
// Solo empuja geometrías a las listas de cada papel (el circuito las funde y les aplica la oclusión de archao.js).
import * as THREE from 'three';

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

// A: { mass, bay, door, sign, steel, hab, glass, rad, blink, hazard, step, seat } → listas de geometrías
export function buildPitComplex(hframe, L, A) {
  const sA = L - 520, sB = L - 120;
  const UP = new THREE.Vector3(0, 1, 0);
  const place = (geo, g, x, y, z) => { geo.applyMatrix4(new THREE.Matrix4().makeBasis(g.rH, UP, g.tH)); geo.translate(g.p.x + g.rH.x * x + g.tH.x * z, g.p.y + y, g.p.z + g.rH.z * x + g.tH.z * z); return geo; };
  // caja (x a través de la pista, y arriba, z a lo largo), con giro opcional alrededor de la tangente
  const hb = (g, x, y, z, w, hh, d, list, rotZ = 0) => { const bx = new THREE.BoxGeometry(w, hh, d); if (rotZ) bx.rotateZ(rotZ); list.push(place(bx, g, x, y, z)); return bx; };
  // sección [[x, y], …] extruida a lo largo de la recta (longitud d, centrada en z)
  const hp = (g, prof, z, d, list) => {
    const sh = new THREE.Shape(prof.map(([x, y]) => new THREE.Vector2(x, y)));
    const ex = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 8 }); ex.translate(0, 0, -d / 2);
    list.push(place(ex, g, 0, 0, z)); return ex;
  };
  // cilindro vertical, o a lo largo de la recta (axis 'z')
  const hc = (g, x, y, z, r, h, list, { axis = 'y', seg = 14, r2 = r } = {}) => {
    const c = new THREE.CylinderGeometry(r2, r, h, seg); if (axis === 'z') c.rotateX(Math.PI / 2);
    list.push(place(c, g, x, y, z)); return c;
  };
  // barra entre dos puntos de la sección (x, y) a una z dada
  const bar = (g, x0, y0, x1, y1, z, t, d, list) => { const len = Math.hypot(x1 - x0, y1 - y0); hb(g, (x0 + x1) / 2, (y0 + y1) / 2, z, len, t, d, list, Math.atan2(y1 - y0, x1 - x0)); };

  // ── Boxes ──
  let mi = 0;
  for (let q = sA; q < sB; q += 40, mi++) {
    const g = hframe(q), r = (k) => h2(q, k);
    // planta baja: masa trasera con zócalo y pilastras de reparto irregular
    hb(g, -47, 4, 0, 16, 10, 40.5, A.mass);
    hb(g, -55.3, 0.6, 0, 0.9, 1.6, 40.5, A.step);
    for (const zp of [-20, -7 + 3 * r(3), 9 + 2 * r(4), 20]) hb(g, -55.2, 5, zp, 0.8, 10.4, 1.4, A.steel);
    for (const zb of [-13.4, 0, 13.4]) {
      hb(g, -38.85, 3.6, zb, 0.2, 6.4, 11, A.bay);                           // fondo del garaje encendido
      const up = 0.35 + 0.5 * h2(q, zb);                                     // puerta subida a distintas alturas
      hb(g, -34.2, 8.6 - up * 2.4, zb, 0.4, 2.8 + (1 - up) * 3.2, 12.2, A.door);
      hb(g, -33.45, 9.55, zb, 0.15, 0.35, 9, A.sign);
    }
    for (const zc of [-20, -6.7, 6.7, 20]) hb(g, -33.7, 4.5, zc, 1.4, 11, 1.6, A.steel);
    // volumen de control volado: sección en cuña que avanza sobre el carril, vidrio inclinado hacia la pista
    hp(g, [[-56, 10.4], [-36.5, 10.4], [-31.5, 13.2], [-33.5, 20.6], [-56, 21.4]], 0, 40.2, A.hab);
    hb(g, -32.6, 16.9, 0, 0.35, 7.6, 39.6, A.glass, -0.27);
    hb(g, -34.2, 13.0, 0, 3.6, 0.4, 40.2, A.steel, 0.5);                      // canto inferior de la cuña
    // cubierta en diente de sierra: lucernarios hacia atrás (no al sol de la pista), número distinto por módulo
    const nT = 3 + Math.floor(r(31) * 3), tw = 21 / nT;
    for (let k = 0; k < nT; k++) {
      const x0 = -55.5 + k * tw, hT = 1.6 + 1.2 * r(33 + k);
      hp(g, [[x0, 21.3], [x0 + tw, 21.3], [x0 + tw, 21.3 + 0.3], [x0 + 0.4, 21.3 + hT]], 0, 39.6, A.steel);
      hb(g, x0 + 0.25, 21.3 + hT / 2, 0, 0.18, hT * 0.8, 38, A.glass);
    }
    // ala fina sobre el carril de boxes, sobre puntales inclinados
    hp(g, [[-38, 11.2], [-20.5, 12.6], [-20.2, 12.9], [-38, 12.2]], 0, 40.5, A.steel);
    for (const zr of [-15 + 2 * r(41), 1 * r(42), 14 - 2 * r(43)]) { bar(g, -33.9, 1.2, -24, 12.3, zr, 0.45, 0.45, A.steel); bar(g, -24, 12.3, -21, 12.7, zr, 0.3, 0.3, A.steel); }
    hb(g, -20.4, 12.4, 0, 0.3, 0.3, 40, A.sign);                              // filo luminoso del ala
    // equipos: núcleo de servicio, depósitos en cunas, radiadores, antena (cada módulo, otra mezcla)
    if (r(51) < 0.55) { const zc = -12 + 24 * r(52); hc(g, -58, 13, zc, 2.6, 26, A.hab, { seg: 18 }); hc(g, -58, 26.4, zc, 3.0, 0.8, A.steel, { seg: 18 }); hb(g, -58, 27.4, zc, 1.2, 1.2, 1.2, A.blink); }
    if (r(53) < 0.6) { const zt = -10 + 20 * r(54), lt = 8 + 8 * r(55);
      hc(g, -61.5, 2.6, zt, 2.0, lt, A.rad, { axis: 'z', seg: 16 }); for (const e of [-1, 1]) hc(g, -61.5, 2.6, zt + e * lt / 2, 2.0, 0.01, A.rad, { axis: 'z', seg: 16, r2: 1.2 });
      for (const zz of [zt - lt * 0.3, zt + lt * 0.3]) hb(g, -61.5, 0.4, zz, 3.2, 1.2, 0.6, A.steel); }
    if (mi % 2 === 0) for (let k = 0; k < 5; k++) hb(g, -52 + k * 3, 24.6, -8, 0.3, 4.6, 12, A.rad);
    if (mi % 3 === 1) { hb(g, -50, 33, 12, 0.6, 22, 0.6, A.steel); hb(g, -50, 44.6, 12, 1.2, 1.2, 1.2, A.blink); }
  }
  // ── Torre de control junto a la meta ──
  { const g = hframe(L - 150);
    hc(g, -66, 31, 0, 4.2, 62, A.hab, { seg: 20, r2: 3.4 });
    hc(g, -66, 4, 0, 7.5, 8, A.mass, { seg: 20, r2: 6 });                     // basamento
    hc(g, -66, 63.5, 0, 9.5, 7, A.glass, { seg: 24, r2: 12.5 });              // cabina troncocónica, vidrio volado
    hc(g, -66, 59.6, 0, 9.8, 0.8, A.steel, { seg: 24 }); hc(g, -66, 67.4, 0, 13.2, 1.0, A.steel, { seg: 24 });
    hc(g, -66, 69.6, 0, 6, 3.4, A.hab, { seg: 20, r2: 4 });
    hc(g, -66, 78, 0, 0.4, 14, A.steel, { seg: 6 }); hb(g, -66, 85.4, 0, 1.6, 1.6, 1.6, A.blink);
    hb(g, -55, 61, 0, 2, 3.4, 22, A.hazard);
    for (let k = 0; k < 3; k++) bar(g, -60, 40 + k * 6, -66, 58, (k - 1) * 4, 0.35, 0.35, A.steel);   // tirantes de la cabina
  }
  // ── Pasarela en celosía sobre la recta (de los boxes a la tribuna) ──
  { const g = hframe(sA + 30), y0 = 26, d = 4.2;                           // al principio del complejo: fuera de la parrilla y de la cámara de salida
    hb(g, 4, y0, 0, 72, 0.5, d, A.steel); hb(g, 4, y0 + 3.6, 0, 72, 0.5, d, A.steel);
    for (const e of [-1, 1]) { hb(g, 4, y0 + 1.8, e * d / 2, 72, 0.12, 0.12, A.steel); hb(g, 4, y0 + 0.1, e * d / 2, 72, 0.4, 0.3, A.steel); }
    for (let k = 0; k < 12; k++) { const x0 = -32 + k * 6; for (const e of [-1, 1]) bar(g, k % 2 ? x0 : x0 + 6, y0, k % 2 ? x0 + 6 : x0, y0 + 3.6, e * d / 2, 0.22, 0.22, A.steel); }
    hb(g, 4, y0 - 0.5, 0, 72, 0.2, 0.5, A.sign);
    for (const x of [-30, 36]) hb(g, x, y0 / 2, 0, 1.6, y0, 1.6, A.steel);
  }
  // ── Tribuna ──
  for (let q = sA + 80; q < sB - 40; q += 40) {
    const g = hframe(q);
    for (let k = 0; k < 6; k++) { hb(g, 34 + k * 3.5, 1.5 + k * 2.2, 0, 3.5, 3 + k * 4.4, 40.5, A.step); if (k % 2 === 0) hb(g, 32.3 + k * 3.5, 2.8 + 4.4 * k, 0, 0.2, 0.25, 39, A.seat); }
    // respaldos por tramos (huecos y pasillos que cambian en cada módulo), vomitorios, barandilla al frente
    for (let k = 0; k < 6; k++) {
      const yk = 3 + k * 4.4 + 0.6, xk = 33 + k * 3.5;
      let z = -20;
      while (z < 20) { const len = 4 + 9 * h2(q + k, z), gap = 1.1 + 1.6 * h2(q - k, z); const z1 = Math.min(20, z + len);
        hb(g, xk + 0.9, yk, (z + z1) / 2, 0.35, 1.0, z1 - z - 0.2, A.door); z = z1 + gap; }
    }
    for (const [k, zv] of [[1, -12 + 6 * h2(q, 1)], [3, 8 * h2(q, 2) - 2], [4, 12 - 5 * h2(q, 5)]]) hb(g, 32.3 + k * 3.5, 1.8 + 4.4 * k, zv, 0.3, 2.6, 3.2, A.door);
    hb(g, 32.1, 3.9, 0, 0.12, 0.12, 40.5, A.steel); for (let zb = -19; zb <= 19; zb += 6.33) hb(g, 32.1, 3.3, zb, 0.12, 1.2, 0.12, A.steel);
    // cubierta curva sobre cerchas en voladizo: el mástil trasero sostiene la cercha y un tirante la cuelga
    const arc = []; for (let k = 0; k <= 10; k++) { const t = k / 10; arc.push([60 - 31 * t, 34 + 3.2 * Math.sin(t * Math.PI * 0.85) - 2.2 * t]); }
    hp(g, [...arc, ...arc.slice().reverse().map(([x, y]) => [x, y + 0.6])], 0, 40.5, A.steel);
    for (const zr of [-18, 18]) {
      hc(g, 60, 21, zr, 0.9, 42, A.steel, { seg: 10 });
      for (let k = 0; k < 6; k++) { const xa = 60 - k * 5, xb = xa - 5, ya = 33 - k * 0.5, yb = ya - 0.5; bar(g, xa, ya - 2.4, xb, yb - 2.2, zr, 0.35, 0.35, A.steel); bar(g, xa, ya - 2.4, xb, yb, zr, 0.22, 0.22, A.steel); }
      bar(g, 60, 42, 38, 33.6, zr, 0.15, 0.15, A.steel);                         // tirante
    }
    hb(g, 29.5, 31.4, 0, 0.4, 1.6, 40.5, A.hazard);
    // fachada trasera con aletas de fondo variable
    hb(g, 57.6, 13, 0, 1, 26, 40.5, A.hab);
    for (let zf = -19.5; zf <= 19.5; zf += 3) hb(g, 58.4 + 0.6 * h2(q, zf), 13, zf, 0.6 + 1.2 * h2(q, zf), 24, 0.35, A.steel);
    hb(g, 58.6, 25.4, 0, 1.4, 0.8, 40.5, A.step);
  }
}
