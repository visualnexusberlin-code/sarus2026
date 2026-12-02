// Logo SENATOR (VANGUARD, transporte oficial hacia Plutón): lemniscata vertical cuyo trazo principal dibuja una S
// (de arriba a la derecha, por la cima, cruza el centro y cierra abajo a la izquierda); los dos arcos que faltan para
// completar el ∞ van en hilo fino. Sello circular grafito alrededor. Sustituye a LOGO_SAILETOR (el nodo conserva el nombre).
// Uso: IN=ships45.glb OUT=x.glb node tools/senator_logo.mjs
import * as THREE from '/home/claude/sarus2026/node_modules/three/build/three.module.js';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.env.IN);
const root = doc.getRoot(), buf = root.listBuffers()[0], LOGOS = root.listScenes()[0].listChildren().find(n => n.getName() === 'LOGOS');
const V = (x, y) => new THREE.Vector2(x, y);
const A0 = 0.37, KX = 1.05, TILT = -0.2;                      // lemniscata de Gerono vertical, inclinada como una cursiva
const lem = (t) => { const x = Math.sin(t) * Math.cos(t) * A0 * KX, y = Math.cos(t) * A0; return V(x * Math.cos(TILT) - y * Math.sin(TILT), x * Math.sin(TILT) + y * Math.cos(TILT)); };
// banda a lo largo de un tramo de la curva, con anchura w(u) (u = 0…1)
const band = (t0, t1, w, n = 90) => {
  const L = [], R = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n, t = t0 + (t1 - t0) * u, p = lem(t), q = lem(t + 1e-3 * Math.sign(t1 - t0)), d = q.clone().sub(p).normalize(), nr = V(-d.y, d.x), h = w(u) / 2;
    L.push(p.clone().addScaledVector(nr, h)); R.push(p.clone().addScaledVector(nr, -h));
  }
  return new THREE.Shape([...L, ...R.reverse()]);
};
const ring = (ro, ri, n = 72) => { const c = (r) => [...Array(n).keys()].map((k) => V(Math.cos(k / n * Math.PI * 2) * r, Math.sin(k / n * Math.PI * 2) * r)); const s = new THREE.Shape(c(ro)); s.holes.push(new THREE.Path(c(ri).reverse())); return s; };
// S: de t = π/4 + 0,18 (arriba a la derecha) a t = −5π/4 − 0,18 (abajo a la izquierda); más gruesa en los dos lomos
const T0 = 0.42, T1 = -Math.PI - 0.42;
const thick = (u) => 0.045 + 0.05 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 2)), 2) * (u < 0.5 ? 1 : 0) + 0.05 * Math.pow(Math.sin(Math.PI * Math.max(0, u * 2 - 1)), 2) * (u >= 0.5 ? 1 : 0);
const S = [band(T0, T1, thick)];
// hilo que completa el ∞ (con un respiro donde se acerca al trazo grueso)
const thin = (u) => 0.026 * Math.min(1, u * 6, (1 - u) * 6);
const ghost = [band(T0 + 0.08, Math.PI / 2 - 0.2, thin, 40), band(-3 * Math.PI / 2 + 0.2, T1 - 0.08, thin, 40)];
const seal = [ring(0.5, 0.468), ring(0.44, 0.432)];
const ext = (shapes, d, z = 0) => { const g = new THREE.ExtrudeGeometry(shapes, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.006, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -d / 2 + z); g.computeVertexNormals(); return g.index ? g.toNonIndexed() : g; };
const gS = ext(S, 0.12), gG = ext(ghost, 0.07), gR = ext(seal, 0.08);
const A = (arr, ty) => doc.createAccessor().setArray(arr).setType(ty).setBuffer(buf);
const mk = (g, m) => doc.createPrimitive().setMaterial(m).setAttribute('POSITION', A(new Float32Array(g.attributes.position.array), 'VEC3')).setAttribute('NORMAL', A(new Float32Array(g.attributes.normal.array), 'VEC3'));
const ION = [0.78, 0.7, 1.0];
const mS = doc.createMaterial('LOGO_SENATOR_S').setBaseColorFactor([0.94, 0.94, 0.95, 1]).setEmissiveFactor(ION.map((v) => v * 0.16)).setMetallicFactor(0.15).setRoughnessFactor(0.24).setDoubleSided(true);
const mG = doc.createMaterial('LOGO_SENATOR_Thread').setBaseColorFactor([0.2, 0.2, 0.22, 1]).setMetallicFactor(0.9).setRoughnessFactor(0.3).setDoubleSided(true);
const mR = doc.createMaterial('LOGO_SENATOR_Seal').setBaseColorFactor([0.09, 0.09, 0.1, 1]).setMetallicFactor(0.6).setRoughnessFactor(0.38).setDoubleSided(true);
const old = LOGOS.listChildren().find(n => n.getName() === 'LOGO_SAILETOR'); if (old) { const m = old.getMesh(); old.dispose(); m?.dispose(); }
LOGOS.addChild(doc.createNode('LOGO_SAILETOR').setMesh(doc.createMesh('LOGO_SENATOR').addPrimitive(mk(gS, mS)).addPrimitive(mk(gG, mG)).addPrimitive(mk(gR, mR))));
const { prune } = await import('@gltf-transform/functions');
await doc.transform(prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }));
await io.write(process.env.OUT, doc); console.log('logo SENATOR ok', gS.attributes.position.count / 3, gG.attributes.position.count / 3, gR.attributes.position.count / 3);
