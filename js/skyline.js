// Siluetas industriales lejanas (dic. 2026): torres-pila monolíticas con aletas en escalera, antenas y grúas,
// repartidas en un anillo lejos del trazado y cargadas hacia el sol, para que se recorten a contraluz en la bruma.
// Solo cajas fusionadas en una malla (≈200 triángulos por torre); la niebla de altura (atmosphere.js) hace el resto:
// cuanto más lejos, más se funden con el color del cielo. Se activa por circuito con `skyline` en circuits.js:
//   skyline: { n, near, far, sunBias, h: [min, max], color, lamp, seed, drop, lift, free, rough, metal }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { QUALITY } from './quality.js';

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

  const body = [], lamps = [];
  const box = (list, cx, cy, cz, w, h, d, rot) => {
    const g = new THREE.BoxGeometry(w, h, d); g.rotateY(rot); g.translate(cx, cy, cz); list.push(g);
  };
  let placed = 0;
  for (let tries = 0; placed < n && tries < n * 20; tries++) {
    // la mayoría hacia el sol (contraluz), el resto alrededor
    const toSun = rnd() < (opts.sunBias ?? 0.65);
    const az = toSun ? sunAz + (rnd() - 0.5) * 1.9 : rnd() * Math.PI * 2;
    const r = near + Math.pow(rnd(), 0.8) * (far - near);
    const x = C.x + Math.cos(az) * r, z = C.z + Math.sin(az) * r;
    if (!clearOf(x, z, 600)) continue;
    let gy = ground && !opts.free ? ground(x, z) : yMin; if (!Number.isFinite(gy)) gy = yMin;
    // `drop`: la torre baja esa altura bajo el suelo (en órbita o sobre un mar de nubes no se le ve el pie)
    const drop = opts.drop ? opts.drop * (0.6 + 0.8 * rnd()) : 0, lift = opts.lift ? (rnd() - 0.3) * opts.lift : 0;
    const base = gy - 25 - drop + lift;
    const H = drop + hMin + Math.pow(rnd(), 1.6) * (hMax - hMin) * (0.6 + 0.4 * (r - near) / (far - near));   // las lejanas, más altas
    const rot = Math.atan2(C.x - x, C.z - z) + (rnd() - 0.5) * 0.6;
    const ca = Math.cos(rot), sa = Math.sin(rot);
    const at = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];
    const cols = 1 + Math.floor(rnd() * 4), W = H * (0.07 + rnd() * 0.06);
    for (let c = 0; c < cols; c++) {
      const h = H * (c === 0 ? 1 : 0.45 + rnd() * 0.5), w = W * (0.7 + rnd() * 0.6), d = W * (0.6 + rnd() * 0.5);
      const lx = (c - (cols - 1) / 2) * W * (1.05 + rnd() * 0.5), [px, pz] = at(lx, (rnd() - 0.5) * W * 0.6);
      box(body, px, base + h / 2, pz, w, h, d, rot);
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
    // grúa ocasional
    if (rnd() < 0.25) {
      const hc = H * (0.7 + rnd() * 0.5), [gx, gz] = at(W * (cols + 1), 0);
      box(body, gx, base + hc / 2, gz, W * 0.12, hc, W * 0.12, rot);
      const jib = H * (0.35 + rnd() * 0.3), [jx, jz] = at(W * (cols + 1) - jib * 0.35, 0);
      box(body, jx, base + hc, jz, jib, W * 0.08, W * 0.08, rot);
    }
    placed++;
  }
  const mat = new THREE.MeshStandardMaterial({ color: opts.color ?? 0x1e1714, roughness: opts.rough ?? 1, metalness: opts.metal ?? 0 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x200805, emissive: opts.lamp ?? 0xff3a1a, emissiveIntensity: 3 });
  own.push(mat, lampMat);
  const out = [];
  for (const [list, m] of [[body, mat], [lamps, lampMat]]) {
    if (!list.length) continue;
    const g = mergeGeometries(list, false); list.forEach((x) => x.dispose()); g.computeBoundingSphere(); own.push(g);
    const mesh = new THREE.Mesh(g, m); mesh.name = 'SKYLINE | industrial silhouettes'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    world.add(mesh); out.push(mesh);
  }
  console.info('[SRS] siluetas lejanas:', placed, 'torres ·', out.reduce((a, m) => a + m.geometry.index.count / 3, 0), 'triángulos');
  return out;
}
