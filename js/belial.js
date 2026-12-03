// BELIAL: base entera empotrada en un pedrusco de los anillos de Saturno (lore de «Cortesía del tiempo»).
// Gramática visual: una mole oscura cortada en la roca, con alas escalonadas llenas de ventanas y una ranura central
// encendida desde abajo; en la cima, un haz de luz y una torre que se estrecha y se corona con una cabeza ancha.
// Muelles con plataformas, grúas y balizas. Todo fundido por material (unas 8 órdenes de dibujo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { facadeShader, blinkByPos } from './skyline.js';
import { trackUniforms } from './dressing.js';
import { megaCluster } from './megatower.js';

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz); const l = (a, b, t) => a + (b - a) * t; return l(l(h2(ix, iz), h2(ix + 1, iz), ux), l(h2(ix, iz + 1), h2(ix + 1, iz + 1), ux), uz); }
function fbm(x, z, o = 4) { let a = 0, w = 0.5, t = 0; for (let i = 0; i < o; i++) { a += vn(x, z) * w; t += w; x = x * 2.03 + 3.1; z = z * 2.03 + 1.7; w *= 0.5; } return a / t; }

// pos: centro del pedrusco · face: dirección horizontal hacia la que mira la fachada (la pista)
export function buildBelial(world, own, pos, face, { lite = false, R = 560 } = {}) {
  const yaw = Math.atan2(face.x, face.z);
  const M = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1));
  const L = { rock: [], hab: [], steel: [], warm: [], cold: [], blink: [], pale: [] };
  const box = (list, x, y, z, w, h, d, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push(g); return g; };
  const cyl = (list, x, y, z, rt, rb, h, seg = 16) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y, z); list.push(g); return g; };

  // ── El pedrusco: hielo sucio, aplastado, con la cara delantera cortada a plano para la fachada ──
  const ZC = R * 0.5, SQ = 0.72, kT = R / 380;
  {
    const g = new THREE.IcosahedronGeometry(1, lite ? 4 : 5), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = 0.78 + 0.42 * fbm(v.x * 2.1 + 9, v.y * 2.1 + v.z * 1.7 + 4, 5) + 0.06 * Math.sin(v.x * 9) * Math.sin(v.y * 7 + v.z * 5);
      let x = v.x * k * R * 1.1, y = v.y * k * R * SQ, z = v.z * k * R;
      if (z > ZC) z = ZC + (z - ZC) * 0.04;                               // el corte de la fachada
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); L.rock.push(g);
  }
  // ── La mole: alas escalonadas a ambos lados de la ranura, encajadas en el corte ──
  const FZ = ZC + 2;
  for (const sd of [-1, 1]) {
    for (let t = 0; t < 3; t++) {
      const kS = R / 380, w = (70 - t * 8) * kS, x0 = sd * (34 + t * 62) * kS + sd * w / 2, h = (300 - t * 70) * kS, y0 = -140 * kS + h / 2, dz = 26 - t * 8;
      box(L.hab, x0, y0, FZ + dz / 2, w, h, dz);
      box(L.steel, x0, y0 + h / 2 + 2, FZ + dz / 2, w + 3, 4, dz + 3);                 // cornisa
      for (let k = 0; k < 4; k++) box(L.warm, x0 - w / 2 + 8 + k * ((w - 16) / 3), y0 + h / 2 + 5, FZ + dz - 1, 2.4, 2.4, 2.4);   // luces del borde
    }
  }
  // ranura central: oscura, con la luz cálida que sube desde la base
  box(L.steel, 0, 20, FZ + 4, 64, 320, 8);
  box(L.warm, 0, -128, FZ + 9, 40, 10, 2);
  for (let y = -110; y < 150; y += 26) box(L.warm, 0, y, FZ + 9, 3, 6 * (1 - (y + 110) / 300) + 1, 1);   // pulsos de la ranura, más débiles arriba
  box(L.cold, 0, 182, FZ + 9, 66, 1.4, 1.4);
  // ── Torre coronada en la cima ──
  const TOP = R * SQ * 0.92, TH = lite ? 260 : 340;
  cyl(L.hab, 0, TOP + TH / 2, -30, 26 * kT, 52 * kT, TH, 20);
  cyl(L.steel, 0, TOP + 8, -30, 62 * kT, 70 * kT, 16, 20);
  cyl(L.hab, 0, TOP + TH + 34, -30, 92 * kT, 34 * kT, 68, 24);                                   // cabeza ancha
  cyl(L.steel, 0, TOP + TH + 71, -30, 98 * kT, 94 * kT, 8, 24);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; box(k % 3 ? L.warm : L.blink, Math.cos(a) * 96 * kT, TOP + TH + 76, -30 + Math.sin(a) * 96 * kT, 4, 4, 4); }
  box(L.steel, 0, TOP + TH + 116, -30, 2.4, 80, 2.4); box(L.blink, 0, TOP + TH + 157, -30, 5, 5, 5);
  // ── Muelles: brazos con plataforma y aro de luces; grúas de celosía ──
  const docks = [[-1, 0.15, 40], [1, -0.05, -30], [1, 0.35, 110]];
  for (const [sd, ty, zz] of docks) {
    const x0 = sd * R * 1.02, y = ty * R, len = 150;
    box(L.steel, x0 + sd * len / 2, y, zz, len, 7, 10);
    box(L.cold, x0 + sd * len / 2, y + 4, zz + 5.4, len, 0.8, 0.8);
    cyl(L.pale, x0 + sd * (len + 30), y, zz, 46, 42, 6, 28);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; box(k % 4 ? L.warm : L.blink, x0 + sd * (len + 30) + Math.cos(a) * 44, y + 3.6, zz + Math.sin(a) * 44, 1.6, 1.2, 1.6); }
    // grúa
    const cx = x0 + sd * 20, cz = zz - 30;
    for (const [dx, dz] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) box(L.steel, cx + dx, y + 40, cz + dz, 1, 80, 1);
    for (let k = 1; k < 8; k++) box(L.steel, cx, y + k * 10, cz, 7, 0.6, 7);
    box(L.steel, cx + sd * 30, y + 80, cz, 70, 2, 2); box(L.blink, cx + sd * 64, y + 81, cz, 2.2, 2.2, 2.2);
  }
  // bocas de hangar a ambos lados de las alas, en el corte: hueco oscuro con el suelo encendido y franjas de luz
  for (const sd of [-1, 1]) for (const [hx, hy] of [[0.78, -0.18], [0.66, 0.3]]) {
    const x = sd * R * hx, y = R * SQ * hy, w = 70 * kT, h = 34 * kT;
    box(L.steel, x, y, FZ + 3, w + 8, h + 8, 6); box(L.steel, x, y, FZ + 5, w, h, 2);
    box(L.warm, x, y - h / 2 + 2, FZ + 7, w * 0.9, 2.2, 1.2);
    for (let k = 0; k < 5; k++) box(L.cold, x - w / 2 + 6 + k * (w - 12) / 4, y + h / 2 + 6, FZ + 7, 2, 2, 1);
  }
    // ciudad-colmena: torres que brotan de la cima y otras que cuelgan bajo el pedrusco, hacia el plano del anillo
    {
      let sd = 91; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      const ML = { core: L.steel, drum: L.hab, deck: L.steel, lamp: L.warm, cable: L.steel, blink: L.blink };
      const m4 = new THREE.Matrix4(), kk = R / 240;
      for (const [x, z, n, h] of lite ? [[-0.42, -0.05, 2, [220, 360]]] : [[-0.42, -0.05, 3, [260, 420]], [0.44, -0.12, 3, [200, 360]], [0.1, -0.45, 2, [180, 300]]]) {
        m4.makeRotationY(rnd() * 6.28).setPosition(x * R, R * SQ * 0.55, z * R);
        megaCluster(ML, m4, { rnd, n, h, down: 120, rc: [7, 11], spread: 60, k: kk });
      }
      if (!lite) for (const [x, z] of [[-0.22, 0.05], [0.3, -0.1]]) {
        m4.makeRotationX(Math.PI).premultiply(new THREE.Matrix4().makeRotationY(rnd() * 6.28)).setPosition(x * R, -R * SQ * 0.5, z * R);
        megaCluster(ML, m4, { rnd, n: 3, h: [220, 380], down: 120, rc: [6, 9], spread: 55, k: kk });
      }
    }
    // luces de posición sobre la roca: anillo de balizas alrededor del corte
  for (let k = 0; k < 28; k++) {
    const a = k / 28 * Math.PI * 2, rx = 300, ry = 210;
    box(k % 2 ? L.warm : L.blink, Math.cos(a) * rx, Math.sin(a) * ry, ZC - 4, 3, 3, 3);
  }

  // ── Materiales ──
  const MT = {
    rock: (() => {
      const m = new THREE.MeshStandardMaterial({ color: 0xa8a196, roughness: 0.9, metalness: 0.02, emissive: 0x2c2721 });
      // borde frío de anillo (contraluz de Saturno) y derrame cálido de la fachada sobre la roca cercana al corte
      m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float rimB = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
          totalEmissiveRadiance += vec3(0.20, 0.24, 0.30) * rimB;`);
      };
      m.customProgramCacheKey = () => 'belialRock1';
      return m;
    })(),
    hab: new THREE.MeshStandardMaterial({ color: 0x23252a, roughness: 0.6, metalness: 0.5, emissive: 0x040506 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5, metalness: 0.8 }),
    warm: new THREE.MeshStandardMaterial({ color: 0x2a1405, emissive: 0xffa04a, emissiveIntensity: 3.2 }),
    cold: new THREE.MeshStandardMaterial({ color: 0x0a1626, emissive: 0x7fdcff, emissiveIntensity: 3.0 }),
    blink: new THREE.MeshStandardMaterial({ color: 0x200404, emissive: 0xff3a1a, emissiveIntensity: 4.0 }),
    pale: new THREE.MeshStandardMaterial({ color: 0x8c9096, roughness: 0.55, metalness: 0.35 }),
  };
  facadeShader(MT.hab, { windows: { color: 0xffd6a0, density: 0.34, k: 1.6, cell: [8.0, 6.5], scan: 180 }, streak: [0.7, 0.68, 0.64] });
  blinkByPos(MT.blink, trackUniforms.uTime, 'belialBlink');
  own.push(...Object.values(MT));
  const group = new THREE.Group(); group.name = 'BELIAL';
  for (const [k, list] of Object.entries(L)) {
    if (!list.length) continue;
    const gg = mergeGeometries(list.map((q) => { for (const a of Object.keys(q.attributes)) if (!['position', 'normal'].includes(a)) q.deleteAttribute(a); return q.index ? q.toNonIndexed() : q; }), false);
    list.forEach((q) => q.dispose()); gg.applyMatrix4(M); if (k !== 'rock') gg.computeVertexNormals();
    const m = new THREE.Mesh(gg, MT[k]); m.castShadow = false; m.receiveShadow = false; group.add(m); own.push(gg);
  }
  // ── El haz: un cono de luz cian que sube desde la cima de la mole ──
  {
    const H = 5200, g = new THREE.CylinderGeometry(70, 26, H, 24, 1, true); g.translate(0, H / 2, 0);
    const bm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: trackUniforms.uTime, uCol: { value: new THREE.Color(0x58e2ff) } },
      vertexShader: `#include <common>
        #include <logdepthbuf_pars_vertex>
        varying float vH; varying vec3 vN; varying vec3 vV;
        void main(){ vH = uv.y; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `#include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float uT; uniform vec3 uCol; varying float vH; varying vec3 vN; varying vec3 vV;
        void main(){
          #include <logdepthbuf_fragment>
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5);
          float fade = pow(1.0 - vH, 1.6) * smoothstep(0.0, 0.02, vH);
          float pulse = 0.85 + 0.15 * sin(uT * 1.3 - vH * 18.0);
          gl_FragColor = vec4(uCol * 1.35, clamp(edge * fade * pulse * 0.6, 0.0, 1.0));
        }`,
    });
    const beam = new THREE.Mesh(g, bm); beam.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 190, FZ - 20)); beam.applyMatrix4(M);
    beam.renderOrder = 5; beam.frustumCulled = false; group.add(beam); own.push(g, bm);
  }
  // ── Rótulo en la cabeza de la torre ──
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x2 = c.getContext('2d');
    x2.fillStyle = '#000'; x2.fillRect(0, 0, 1024, 256); x2.fillStyle = '#fff'; x2.textAlign = 'center'; x2.textBaseline = 'middle';
    x2.font = 'bold 168px "Arial Narrow", Impact, sans-serif'; x2.fillText('BELIAL', 512, 132);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const sm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(1.0, 0.7, 0.4), side: THREE.DoubleSide, fog: false });
    const q = new THREE.PlaneGeometry(220, 55); q.translate(0, TOP + TH + 36, -30 + 68 * kT);
    q.applyMatrix4(new THREE.Matrix4().makeRotationX(0)); q.applyMatrix4(M);
    const m = new THREE.Mesh(q, sm); m.renderOrder = 6; group.add(m); own.push(tex, sm, q);
  }
  world.add(group);
  return group;
}
