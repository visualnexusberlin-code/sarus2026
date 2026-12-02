// WOLFEN_6 (dic. 2026): espolón rompehielos en el morro. WOLFEN es de Phobos: el morro picudo se blinda para apartar
// fragmentos de asteroide y, si hace falta, entrar en roca. Funda facetada (octógono) que se ciñe al casco real por rayos
// en el tercio delantero, nervios de refuerzo, quilla vertical afilada y una punta en cuchilla que sobresale del morro.
// Acero gastado: textura de arañazos a lo largo, golpes con borde brillante; ship.js añade el desgaste de WOLFEN.
// Uso: F=ships45.glb LITEF=ships45_lite.glb OUT=dir [LEN=1.15 EXT=0.38] node tools/wolfen_ram.mjs
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { vec3 } from 'gl-matrix';
import sharp from 'sharp';

const NODE = 'WOLFEN_6', LEN = +(process.env.LEN || 1.15), EXT = +(process.env.EXT || 0.38), OFF = 0.028, NS = 30;
const DIRS = 8;   // octógono: arriba, hombros, costados, bajos, quilla

let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
async function scratchTextures() {
  const S = 1024; let lines = '', dents = '';
  for (let i = 0; i < 900; i++) {   // arañazos: casi todos a lo largo (v), algunos cruzados
    const x = rnd() * S, y = rnd() * S, len = 20 + Math.pow(rnd(), 2) * 260, a = (rnd() < 0.8 ? 0 : (rnd() - 0.5) * 1.6) + (rnd() - 0.5) * 0.25;
    const x2 = x + Math.sin(a) * len, y2 = y + Math.cos(a) * len, w = 0.5 + Math.pow(rnd(), 3) * 2.5, o = 0.25 + rnd() * 0.6;
    lines += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#c9ccd0" stroke-opacity="${o.toFixed(2)}" stroke-width="${w.toFixed(2)}"/>`;
  }
  for (let i = 0; i < 70; i++) {    // golpes: hueco oscuro con borde claro
    const x = rnd() * S, y = rnd() * S, r = 3 + Math.pow(rnd(), 2) * 16;
    dents += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(r * 1.4).toFixed(1)}" ry="${r.toFixed(1)}" fill="#1c1d1f" fill-opacity="0.7" stroke="#d8dade" stroke-opacity="0.6" stroke-width="1.4"/>`;
  }
  const base = `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="4" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 0.29  0 0 0 0 0.3  0 0 0 0 0.31  0 0 0 0.55 0"/></filter>`;
  const svg = (col, scr, dnt) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><defs>${base}</defs><rect width="${S}" height="${S}" fill="${col}"/><rect width="${S}" height="${S}" filter="url(#n)"/>${scr}${dnt}</svg>`;
  const bc = await sharp(Buffer.from(svg('#2c2f32', lines, dents))).removeAlpha().jpeg({ quality: 88 }).toBuffer();
  // metal-rugosidad: G rugosidad (0,55 base, arañazos más pulidos), B metal (0,85)
  const mr = await sharp(Buffer.from(svg('#00', '', ''))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const scr = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="#000"/>${lines.replaceAll('#c9ccd0', '#fff')}</svg>`)).removeAlpha().greyscale().raw().toBuffer();
  const out = Buffer.alloc(S * S * 3);
  for (let k = 0; k < S * S; k++) { const s = scr[k] / 255; out[k * 3] = 255; out[k * 3 + 1] = Math.round((0.55 - 0.28 * s) * 255); out[k * 3 + 2] = Math.round(0.85 * 255); }
  void mr;
  const mrJ = await sharp(out, { raw: { width: S, height: S, channels: 3 } }).jpeg({ quality: 88 }).toBuffer();
  return { bc, mr: mrJ };
}

function hullTris(V) {
  const tris = [];
  const H = V.listChildren().find((c) => c.getName() === NODE + '_hull');
  H.traverse((n) => { const m = n.getMesh(); if (!m) return; const M = n.getWorldMatrix();
    for (const p of m.listPrimitives()) { const P = p.getAttribute('POSITION'), I = p.getIndices(), q = []; const v = [0, 0, 0];
      for (let i = 0; i < I.getCount(); i++) { P.getElement(I.getScalar(i), v); q.push(vec3.transformMat4([], v, M)); if (q.length === 3) { tris.push(q.slice()); q.length = 0; } } } });
  return tris;
}
// rayo dentro del plano z = cte: desde O (fuera) hacia D; devuelve el primer punto del casco
function hitIn(tris, O, D) {
  let best = Infinity;
  for (const [a, b, c] of tris) {
    const e1 = vec3.sub([], b, a), e2 = vec3.sub([], c, a), pv = vec3.cross([], D, e2), det = vec3.dot(e1, pv); if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, tv = vec3.sub([], O, a), u = vec3.dot(tv, pv) * inv; if (u < 0 || u > 1) continue;
    const qv = vec3.cross([], tv, e1), v = vec3.dot(D, qv) * inv; if (v < 0 || u + v > 1) continue;
    const t = vec3.dot(e2, qv) * inv; if (t > 1e-5 && t < best) best = t;
  }
  return best;
}

async function apply(doc, tex) {
  const root = doc.getRoot(), V = root.listScenes()[0].listChildren().find((n) => n.getName() === NODE);
  for (const c of [...V.listChildren()]) if (c.getName() === NODE + '_ram') c.dispose();
  const all = hullTris(V);
  let tip = [0, 0, -Infinity]; for (const t of all) for (const p of t) if (p[2] > tip[2]) tip = p;
  const z0 = tip[2] - LEN;
  const tris = all.filter((t) => t.some((p) => p[2] > z0 - 0.1));        // solo el morro: rayos rápidos
  // centro vertical por rodaja (rayos arriba/abajo en x = 0)
  const prof = [];
  for (let k = 0; k <= NS; k++) {
    const f = k / NS, z = z0 + f * (LEN + EXT), onHull = z < tip[2] - 0.015;
    if (onHull) {
      const yt = 3 - hitIn(tris, [0, 3, z], [0, -1, 0]), yb = -3 + hitIn(tris, [0, -3, z], [0, 1, 0]);
      const yc = isFinite(yt) && isFinite(yb) ? (yt + yb) / 2 : tip[1];
      const ring = [];
      for (let d = 0; d < DIRS; d++) {
        const a = Math.PI / 2 - (d / DIRS) * Math.PI * 2, D = [Math.cos(a), Math.sin(a), 0];
        const O = [D[0] * 3, yc + D[1] * 3, z], t = hitIn(tris, O, [-D[0], -D[1], 0]);
        ring.push(isFinite(t) ? [O[0] - D[0] * t, O[1] - D[1] * t, z] : null);
      }
      prof.push({ z, yc, ring, f });
    } else prof.push({ z, yc: null, ring: null, f });
  }
  // rellenar huecos y prolongar la punta en cuchilla
  const last = prof.filter((p) => p.ring && p.ring.every(Boolean)).pop();
  for (const p of prof) if (p.ring) p.ring = p.ring.map((q, d) => q || last.ring[d]);
  const lastZ = last.z;
  for (const p of prof) if (!p.ring) {
    const t = Math.min(1, (p.z - lastZ) / (tip[2] + EXT - lastZ));
    p.ring = last.ring.map(([x, y]) => [x * Math.pow(1 - t, 1.6), last.yc + (y - last.yc) * (1 - t) * (1 - 0.35 * t), p.z]);
    p.yc = last.yc;
  }
  // desplazar hacia fuera, nervios de refuerzo y espina dorsal/quilla en cuchilla
  const bands = [0.18, 0.42, 0.66];
  for (const p of prof) {
    const band = bands.some((b) => Math.abs(p.f - b) < 0.6 / NS) ? 0.022 : 0;
    p.ring = p.ring.map(([x, y, z], d) => {
      const dx = x, dy = y - p.yc, l = Math.hypot(dx, dy) || 1, o = OFF + band + (d === 0 ? 0.05 : d === DIRS / 2 ? 0.035 : 0) * (1 - 0.6 * p.f);
      return [x + dx / l * o, y + dy / l * o, z];
    });
  }
  // malla facetada sin índices compartidos (normales planas)
  const pos = [], nrm = [], uv = [];
  const tri = (a, b, c, ua, ub, uc) => { const n = vec3.normalize([], vec3.cross([], vec3.sub([], b, a), vec3.sub([], c, a))); pos.push(...a, ...b, ...c); nrm.push(...n, ...n, ...n); uv.push(...ua, ...ub, ...uc); };
  for (let k = 0; k < prof.length - 1; k++) {
    const A = prof[k].ring, B = prof[k + 1].ring, va = prof[k].f * 2.2, vb = prof[k + 1].f * 2.2;
    for (let d = 0; d < DIRS; d++) { const e = (d + 1) % DIRS, ua = d / DIRS, ub = (d + 1) / DIRS;
      tri(A[d], B[d], A[e], [ua, va], [ua, vb], [ub, va]); tri(A[e], B[d], B[e], [ub, va], [ua, vb], [ub, vb]); }
  }
  // punta: todos los vértices del último anillo a un punto
  const end = [0, prof[prof.length - 1].yc, tip[2] + EXT + 0.04], R = prof[prof.length - 1].ring;
  for (let d = 0; d < DIRS; d++) { const e = (d + 1) % DIRS; tri(R[d], end, R[e], [d / DIRS, 2.2], [(d + 0.5) / DIRS, 2.3], [(d + 1) / DIRS, 2.2]); }
  // cierre trasero (cara hacia la cabina): no se ve casi, pero evita mirar dentro
  const C0 = prof[0].ring, cc = [0, prof[0].yc, prof[0].z];
  for (let d = 0; d < DIRS; d++) { const e = (d + 1) % DIRS; tri(C0[e], cc, C0[d], [0, 0], [0, 0], [0, 0]); }

  const buf = root.listBuffers()[0], A = (arr, t) => doc.createAccessor().setArray(arr).setType(t).setBuffer(buf);
  const tB = doc.createTexture('WOLFEN_ram_bc').setImage(new Uint8Array(tex.bc)).setMimeType('image/jpeg');
  const tM = doc.createTexture('WOLFEN_ram_mr').setImage(new Uint8Array(tex.mr)).setMimeType('image/jpeg');
  const mat = doc.createMaterial('WOLFEN | Icebreaker ram').setBaseColorTexture(tB).setMetallicRoughnessTexture(tM).setMetallicFactor(1).setRoughnessFactor(1).setDoubleSided(true);
  const prim = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', A(new Float32Array(pos), 'VEC3')).setAttribute('NORMAL', A(new Float32Array(nrm), 'VEC3')).setAttribute('TEXCOORD_0', A(new Float32Array(uv), 'VEC2'));
  V.addChild(doc.createNode(NODE + '_ram').setMesh(doc.createMesh(NODE + '_ram').addPrimitive(prim)));
  console.log('espolón:', pos.length / 9, 'triángulos · punta', tip.map((v) => v.toFixed(2)).join(','), '→ +', EXT, 'm');
}
const tex = await scratchTextures();
if (process.env.PREVIEW) await sharp(tex.bc).toFile(process.env.PREVIEW);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const full = await io.read(process.env.F); await apply(full, tex); await io.write(`${process.env.OUT}/ships45.glb`, full);
if (process.env.LITEF) { const io2 = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE); const lite = await io2.read(process.env.LITEF); await apply(lite, { bc: await sharp(tex.bc).resize(512).jpeg().toBuffer(), mr: await sharp(tex.mr).resize(512).jpeg().toBuffer() }); await io2.write(`${process.env.OUT}/ships45_lite.glb`, lite); }
