// Torres-colmena: fustes verticales con tambores apilados, cubiertas-balcón, puntales, cables colgantes
// y pasarelas entre torres. Ciudad vertical que sube del vacío y se pierde hacia abajo.
// Todo se emite en listas por papel; el que llama fusiona por material.
//   L = { core, drum, deck, lamp, cable, blink }
// Las caras son planas (prismas) para que las ventanas de facadeShader lean bien en cada cara.
import * as THREE from 'three';

const flat = (g) => { const n = g.toNonIndexed(); g.dispose(); n.deleteAttribute('uv'); n.computeVertexNormals(); return n; };

export function megaCluster(L, m4, { rnd = Math.random, n = 3, h = [160, 320], down = 180, rc = [6, 10], spread = 60, k = 1 } = {}) {
  const put = (list, g) => { g.applyMatrix4(m4); list.push(g); };
  const prism = (list, rTop, rBot, hh, x, y, z, seg = 14, rot = 0) => {
    const g = flat(new THREE.CylinderGeometry(rTop, rBot, hh, seg, 1, false)); g.rotateY(rot); g.translate(x, y + hh / 2, z); put(list, g);
  };
  const box = (list, x, y, z, w, hh, d, ry = 0, rz = 0) => {
    const g = flat(new THREE.BoxGeometry(w, hh, d)); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); put(list, g);
  };
  const towers = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.8, r = i === 0 ? 0 : spread * (0.6 + rnd() * 0.5);
    const T = { x: Math.cos(a) * r, z: Math.sin(a) * r, h: (h[0] + rnd() * (h[1] - h[0])) * (i === 0 ? 1.15 : 1) * k, rc: (rc[0] + rnd() * (rc[1] - rc[0])) * k, tiers: [] };
    towers.push(T);
    const y0 = -down * k * (0.6 + rnd() * 0.6), seg = 12 + 2 * Math.floor(rnd() * 3), rot = rnd() * Math.PI;
    // fuste y costillas verticales
    prism(L.core, T.rc, T.rc * 1.1, T.h - y0, T.x, y0, T.z, seg, rot);
    for (let c = 0; c < 4; c++) { const ca = rot + c * Math.PI / 2; box(L.core, T.x + Math.cos(ca) * (T.rc + 0.9), (T.h + y0) / 2, T.z + Math.sin(ca) * (T.rc + 0.9), 1.6 * k, T.h - y0, 1.6 * k, -ca); }
    // tambores apilados: alternan cuerpos habitados, platillos abiertos y cuellos estrechos
    let y = y0 + 10 * k;
    while (y < T.h - 24 * k) {
      const kind = rnd(), th = (8 + rnd() * 10) * k;
      if (kind < 0.7) {
        const rr = T.rc * (1.7 + rnd() * 1.9);
        prism(L.drum, rr, rr * (0.92 + rnd() * 0.12), th, T.x, y, T.z, seg, rot);
        prism(L.deck, rr * 1.16, rr * 1.16, 1.3 * k, T.x, y + th, T.z, seg, rot);           // cubierta-balcón
        prism(L.cable, rr * 1.18, rr * 1.18, 0.9 * k, T.x, y + th + 1.3 * k, T.z, seg * 2, rot); // baranda (anillo fino)
        if (rnd() < 0.35) prism(L.lamp, rr * 1.165, rr * 1.165, 0.3 * k, T.x, y + th - 0.4 * k, T.z, seg, rot);  // canto encendido bajo algunos balcones
        T.tiers.push({ y: y + th + 1.3 * k, r: rr * 1.16 });
        // puntales bajo el tambor
        if (rnd() < 0.7) for (let s = 0; s < 6; s++) { const sa = rot + s * Math.PI / 3, rm = (T.rc + rr) / 2; box(L.core, T.x + Math.cos(sa) * rm, y - 3 * k, T.z + Math.sin(sa) * rm, rr - T.rc, 0.9 * k, 0.9 * k, -sa, 0.5); }
        // cables que cuelgan del canto
        const nc = Math.floor(rnd() * 4);
        for (let c = 0; c < nc; c++) { const ca = rnd() * Math.PI * 2, len = (12 + rnd() * 50) * k; box(L.cable, T.x + Math.cos(ca) * rr * 1.1, y - len / 2, T.z + Math.sin(ca) * rr * 1.1, 0.35 * k, len, 0.35 * k); }
        y += th + (4 + rnd() * 14) * k;
      } else if (kind < 0.84) {
        // platillo: cono abierto hacia arriba, como un cáliz con su anillo de luces
        const rr = T.rc * (3.2 + rnd() * 2.2), hh = th * 0.7;
        prism(L.deck, rr, T.rc * 1.3, hh, T.x, y, T.z, seg * 2, rot);
        prism(L.drum, rr * 0.82, rr * 0.82, th * 0.55, T.x, y + hh, T.z, seg * 2, rot);
        if (rnd() < 0.5) prism(L.lamp, rr * 1.01, rr * 1.01, 0.3 * k, T.x, y + hh - 0.2 * k, T.z, seg * 2, rot);
        T.tiers.push({ y: y + hh, r: rr });
        y += hh + th * 0.55 + (6 + rnd() * 10) * k;
      } else {
        // cuello: anillo de servicio estrecho
        prism(L.core, T.rc * 1.35, T.rc * 1.35, 3 * k, T.x, y, T.z, seg, rot);
        if (rnd() < 0.4) prism(L.lamp, T.rc * 1.37, T.rc * 1.37, 0.3 * k, T.x, y + 1.3 * k, T.z, seg, rot);
        y += (8 + rnd() * 10) * k;
      }
    }
    // remate: aguja con baliza
    prism(L.core, 0.6 * k, T.rc * 0.7, 40 * k, T.x, T.h - 24 * k, T.z, 8, rot);
    box(L.blink, T.x, T.h + 17 * k, T.z, 1.6 * k, 1.6 * k, 1.6 * k);
    // raíz: el fuste se deshilacha hacia abajo en cables largos
    for (let c = 0; c < 3; c++) { const ca = rnd() * Math.PI * 2, len = (40 + rnd() * 90) * k; box(L.cable, T.x + Math.cos(ca) * T.rc * 0.8, y0 - len / 2, T.z + Math.sin(ca) * T.rc * 0.8, 0.5 * k, len, 0.5 * k); }
  }
  // pasarelas entre torres, a la altura de un balcón compartido
  for (let i = 1; i < towers.length; i++) {
    const A = towers[0], B = towers[i];
    const lvls = A.tiers.filter((t) => B.tiers.some((u) => Math.abs(u.y - t.y) < 14 * k));
    for (const t of lvls.filter((_, j) => j % 2 === 0).slice(0, 3)) {
      const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
      box(L.deck, mx, t.y, mz, len, 0.8 * k, 3.2 * k, -ang);
      for (const sd of [-1, 1]) box(L.core, mx - Math.sin(ang) * sd * 1.6 * k, t.y + 1.1 * k, mz + Math.cos(ang) * sd * 1.6 * k, len, 0.25 * k, 0.25 * k, -ang);
      const nl = Math.floor(len / (14 * k));
      for (let l = 1; l < nl; l++) { const f = l / nl; box(L.lamp, A.x + dx * f, t.y - 0.6 * k, A.z + dz * f, 0.8 * k, 0.3 * k, 0.8 * k); }
      // cable de cuelgue bajo la pasarela
      box(L.cable, mx, t.y - 9 * k, mz, 0.3 * k, 18 * k, 0.3 * k);
    }
  }
  return towers;
}
