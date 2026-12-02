// NEXUS_8 (dic. 2026): junta negra que sigue todo el contorno de contacto entre la cúpula y el casco.
// La junta original («NEXUS | flush canopy gasket») queda enterrada en el casco por los costados y solo asoma delante
// y detrás: se leía como un error. Aquí se busca el contorno real con rayos verticales (por cada ángulo, el radio donde
// lo primero que se toca deja de ser la cúpula y pasa a ser el casco) y se tiende una cinta fina sobre el casco.
// Uso: F=ships45.glb LITEF=ships45_lite.glb OUT=dir [W=0.05] node tools/nexus_gasket.mjs
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4, vec3 } from 'gl-matrix';

const NODE = 'NEXUS_8', W = +(process.env.W || 0.05), NA = 128;
const CANOPY = /integrated smoked canopy|turquoise cockpit sill|flush canopy gasket/;

function trisOf(node, out) {
  const m = node.getMesh(); if (!m) return;
  const M = node.getWorldMatrix();
  for (const p of m.listPrimitives()) {
    const P = p.getAttribute('POSITION'), I = p.getIndices(); const n = I ? I.getCount() : P.getCount();
    const v = [0, 0, 0], q = [];
    for (let i = 0; i < n; i++) { P.getElement(I ? I.getScalar(i) : i, v); const w = vec3.transformMat4([], v, M); q.push(w); if (q.length === 3) { out.push(q.slice()); q.length = 0; } }
  }
}
function rayDown(tris, x, z) {   // altura más alta tocada en (x, z)
  let best = -Infinity;
  for (const [a, b, c] of tris) {
    const minx = Math.min(a[0], b[0], c[0]), maxx = Math.max(a[0], b[0], c[0]), minz = Math.min(a[2], b[2], c[2]), maxz = Math.max(a[2], b[2], c[2]);
    if (x < minx || x > maxx || z < minz || z > maxz) continue;
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-12) continue;
    const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, l3 = 1 - l1 - l2;
    if (l1 < 0 || l2 < 0 || l3 < 0) continue;
    best = Math.max(best, l1 * a[1] + l2 * b[1] + l3 * c[1]);
  }
  return best;
}

async function apply(doc) {
  const root = doc.getRoot(), V = root.listScenes()[0].listChildren().find((n) => n.getName() === NODE);
  for (const c of [...V.listChildren()]) if (c.getName() === NODE + '_gasket') c.dispose();
  const can = [], hull = []; let gmat = null;
  V.traverse((n) => {
    if (n.getName() === NODE + '_name' || /_ion$|_hover$/.test(n.getName()) || /^PILOT/.test(n.getName())) return;
    if (CANOPY.test(n.getName())) { trisOf(n, can); if (/gasket/.test(n.getName())) gmat = n.getMesh().listPrimitives()[0].getMaterial(); }
    else if (n.getName() === NODE + '_hull') trisOf(n, hull);
  });
  // centro de la cúpula en planta
  let cx = 0, cz = 0, R = 0; can.forEach((t) => t.forEach((p) => { cx += p[0]; cz += p[2]; })); cx /= can.length * 3; cz /= can.length * 3;
  can.forEach((t) => t.forEach((p) => { R = Math.max(R, Math.hypot(p[0] - cx, p[2] - cz)); }));
  const ring = [];
  for (let k = 0; k < NA; k++) {
    const a = (k / NA) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    const onCanopy = (r) => { const x = cx + dx * r, z = cz + dz * r; const yc = rayDown(can, x, z), yh = rayDown(hull, x, z); return yc > yh + 0.002; };
    let lo = 0, hi = R * 1.05; if (!onCanopy(lo)) continue;
    for (let it = 0; it < 18; it++) { const m = (lo + hi) / 2; if (onCanopy(m)) lo = m; else hi = m; }
    const r0 = lo - W * 0.25, r1 = lo + W;
    const y0 = rayDown(can, cx + dx * r0, cz + dz * r0), y1 = rayDown(hull, cx + dx * r1, cz + dz * r1);
    if (!isFinite(y0) || !isFinite(y1)) continue;
    ring.push([[cx + dx * r0, y0 + 0.003, cz + dz * r0], [cx + dx * r1, y1 + 0.004, cz + dz * r1]]);
  }
  const pos = [], nrm = [], idx = [];
  ring.forEach(([a, b]) => { pos.push(...a, ...b); nrm.push(0, 1, 0, 0, 1, 0); });
  for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length, a = i * 2, b = a + 1, c = j * 2, d = c + 1; idx.push(a, c, b, b, c, d); }
  const buf = root.listBuffers()[0], A = (arr, t) => doc.createAccessor().setArray(arr).setType(t).setBuffer(buf);
  const prim = doc.createPrimitive().setMaterial(gmat).setAttribute('POSITION', A(new Float32Array(pos), 'VEC3')).setAttribute('NORMAL', A(new Float32Array(nrm), 'VEC3')).setIndices(A(new Uint32Array(idx), 'SCALAR'));
  V.addChild(doc.createNode(NODE + '_gasket').setMesh(doc.createMesh(NODE + '_gasket').addPrimitive(prim)));
  console.log('junta:', ring.length, 'de', NA, 'ángulos · radio medio', (ring.reduce((s, [a]) => s + Math.hypot(a[0] - cx, a[2] - cz), 0) / ring.length).toFixed(3), 'm');
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const full = await io.read(process.env.F); await apply(full); await io.write(`${process.env.OUT}/ships45.glb`, full);
if (process.env.LITEF) { const io2 = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE); const lite = await io2.read(process.env.LITEF); await apply(lite); await io2.write(`${process.env.OUT}/ships45_lite.glb`, lite); }
