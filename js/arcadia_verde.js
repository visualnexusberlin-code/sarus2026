// ARCADIA · torres jardín (dic. 2026, Dear: «sensación de una Tierra futura»). Solo ?ciudad2.
// Sustituyen el lomo oscuro de cada monolito (losas lisas con rótulo) por una torre de tres hojas escalonadas sobre la
// misma huella: muro cortina claro, jardines en altura cada ~140 m (losa, césped, árboles, canto de luz), cubiertas
// plantadas y un mástil en la hoja central. La rampa curva de lanzamiento del GLB se queda: los cohetes salen igual.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { curtainWall } from './landscape.js';

export function buildTorresJardin({ world, own, monos, jardin = null }) {   // jardin: lista donde apuntar los árboles (los planta bosque.js)
  const T0 = performance.now(); let a0 = 4271; const r = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, Rn = (a, b) => a + (b - a) * r();
  const W = [], S = [], G = [], Lz = [];
  const withB = (g, y) => { g.setAttribute('aB', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(y), 1)); return g; };
  const caja = (arr, w, h, d, x, y, z, rot = 0, by = null) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(rot); g.translate(x, y + h / 2, z); g.deleteAttribute('uv'); arr.push(by === null ? g : withB(g, by)); return g; };
  const verde = (g) => { const n = g.attributes.position.count, c = new Float32Array(n * 3), k = Rn(0.75, 1.1); for (let i = 0; i < n; i++) { const v = Rn(0.85, 1.12) * k; c[i * 3] = 0.24 * v; c[i * 3 + 1] = 0.42 * v; c[i * 3 + 2] = 0.16 * v; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); G.push(g); };
  let n = 0;
  for (const m of monos) {
    const b = m.box, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z, H = b.max.y, y0 = b.min.y;
    const largo = sz >= sx, L = Math.max(sx, sz), A = Math.min(sx, sz), rot = largo ? 0 : Math.PI / 2;
    const P = (u, v) => (largo ? [cx + v, cz + u] : [cx + u, cz + v]);   // u a lo largo de la losa, v a lo ancho
    // podio plantado: el pie de la torre sale de un jardín, no del asfalto
    { const [x, z] = P(0, 0); caja(S, A * 1.5, 10, L * 1.08, x, y0, z, rot); const g = new THREE.BoxGeometry(A * 1.42, 1.4, L * 1.02); g.rotateY(rot); g.translate(x, y0 + 10.7, z); verde(g); }
    const hojas = [[-1, 0.78, 0.12], [0, 0.9, -0.1], [1, 1.0, 0]];   // la hoja delantera, alineada con el lomo, sube hasta el arranque de la rampa
    for (const [k, fh, dv] of hojas) {
      const lu = L / 3 * 1.06, au = A * (k === 1 ? 1.0 : 0.8), hu = (H - y0) * fh, [x, z] = P(k * L / 3, dv * A), top = y0 + hu;
      let y = y0 + 10, piso = 0;
      while (y < top - 30) {
        const tramo = Math.min(140 - piso * 6, top - y), cuerpo = tramo - 24;
        if (cuerpo < 20) break;
        caja(W, au, cuerpo, lu, x, y, z, rot, y0);                                 // cuerpo de vidrio
        y += cuerpo;
        if (y + 24 >= top - 4) break;
        // jardín en altura: núcleo retranqueado, losa volada con canto de luz, césped y árboles
        caja(W, au * 0.42, 24, lu * 0.42, x, y, z, rot, y0);
        for (const sd of [-1, 1]) { const [vx, vz] = P(k * L / 3, dv * A + sd * au * 0.56); const g = new THREE.BoxGeometry(largo ? 1.2 : lu * 1.02, Rn(5, 9), largo ? lu * 1.02 : 1.2); g.translate(vx, y - 2, vz); verde(g); }   // verde que cuelga del canto
        caja(S, au * 1.12, 2.2, lu * 1.06, x, y, z, rot);
        { const g = new THREE.BoxGeometry(au * 1.06, 1.2, lu * 1.0); g.rotateY(rot); g.translate(x, y + 2.8, z); verde(g); }
        { const e = caja(Lz, au * 1.125, 0.5, lu * 1.065, x, y + 0.6, z, rot); }
        const na = 12 + Math.floor(r() * 7);
        for (let i = 0; i < na; i++) { const uu = Rn(-0.45, 0.45) * lu, vv = (r() < 0.5 ? -1 : 1) * Rn(0.28, 0.5) * au, [tx, tz] = P(k * L / 3 + uu, dv * A + vv), s = Rn(5.5, 10); if (jardin) { jardin.push({ x: tx, y: y + 3.2, z: tz, s }); continue; } const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, Rn(1.1, 1.6), 1); g.translate(tx, y + 3.4 + s, tz); verde(g); }
        y += 24; piso++;
      }
      // cubierta plantada con pretil
      caja(S, au * 1.04, 3, lu * 1.02, x, y, z, rot);
      { const g = new THREE.BoxGeometry(au * 0.96, 1.2, lu * 0.94); g.rotateY(rot); g.translate(x, y + 3.4, z); verde(g); }
      caja(Lz, au * 1.05, 0.5, lu * 1.03, x, y + 2.4, z, rot);
      if (k === 1) { caja(S, 4, 140, 4, x, y + 3, z); caja(Lz, 7, 3, 7, x, y + 143, z); }   // mástil con baliza
    }
    n++;
  }
  if (!n) return null;
  const mk = (arr) => { arr = arr.map((q) => { if (!q.index) return q; const h = q.toNonIndexed(); q.dispose(); return h; }); const g = mergeGeometries(arr, false); arr.forEach((q) => q.dispose()); g.computeBoundingSphere(); own.push(g); return g; };
  // muro cortina de día: paneles marfil, vidrio azul verdoso, ventanas apenas encendidas
  const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.6 });
  curtainWall(wm, { panel: [0.62, 0.6, 0.55], pier: [0.78, 0.76, 0.7], glass: [0.05, 0.11, 0.13], dust: [0.5, 0.5, 0.45], dustK: 0.1, roof: [0.5, 0.5, 0.47],
    warm: [0.5, 0.42, 0.3], cool: [0.4, 0.5, 0.55], coolK: 0.4, floor: 4.2, plinth: 9, attr: true, groundY: null, key: 'arcadiaVerde' });
  const sm = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.55, metalness: 0.1 });
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true });
  const lm = new THREE.MeshStandardMaterial({ color: 0x0b1a1a, emissive: 0x9ffcf0, emissiveIntensity: 1.6, roughness: 0.4 });
  own.push(wm, sm, gm, lm);
  const grp = new THREE.Group(); grp.name = 'ARCADIA | torres jardín';
  for (const [arr, mat] of [[W, wm], [S, sm], [G, gm], [Lz, lm]]) { if (!arr.length) continue; const me = new THREE.Mesh(mk(arr), mat); me.castShadow = me.receiveShadow = mat !== lm; grp.add(me); }
  world.add(grp);
  let tri = 0; grp.traverse((o) => { if (o.isMesh) tri += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; });
  console.info(`[SRS] ARCADIA: ${n} torres jardín · ${Math.round(tri / 1000)}k triángulos · ${(performance.now() - T0).toFixed(0)} ms`);
  return grp;
}
