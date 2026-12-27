// LUCES DE PROMOCIÓN de la nave insignia (Dear, 27 dic. 2026): dirigible publicitario del futuro. Solo calidad completa; ?nopromo las quita.
//  · mástiles: varas finas en abanico, con puntos de luz que se encienden de la base a la punta;
//  · focos: haces azules de luz volumétrica que barren despacio desde la quilla;
//  · pantallas: dos vallas en V bajo la quilla (una por costado), con marco de bombillas y carteles de la SARUS y sus escuderías.
// Coordenadas en unidades del modelo (proa +X, 1,9 de eslora).
import * as THREE from 'three';
import { CARTELES } from './promo_textos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const LOG_V = '#include <common>\n#include <logdepthbuf_pars_vertex>', LOG_F = '#include <common>\n#include <logdepthbuf_pars_fragment>';
const CW = 1024, CH = 640;

function carteles() {
  const n = CARTELES.length, c = document.createElement('canvas'); c.width = CW * 2; c.height = CH * Math.ceil(n / 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pinta = () => CARTELES.forEach((a, i) => {
    const g = c.getContext('2d'), r = (k) => { const s = Math.sin(i * 57.3 + k * 91.7) * 43758.5; return s - Math.floor(s); }, [ci, ho, as] = a.c;
    g.save(); g.translate((i % 2) * CW, Math.floor(i / 2) * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip();
    const f = g.createLinearGradient(0, 0, 0, CH); f.addColorStop(0, ci); f.addColorStop(0.62, ci); f.addColorStop(1, ho); g.fillStyle = f; g.fillRect(0, 0, CW, CH);
    g.strokeStyle = g.fillStyle = as;
    if (a.m === 'orbitas') { g.lineWidth = 4; for (let k = 0; k < 6; k++) { g.globalAlpha = 0.5 - k * 0.06; g.beginPath(); g.ellipse(CW * 0.5, CH * 1.02, 230 + k * 105, 90 + k * 62, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; const an = -0.5 - r(k) * 2.1; g.beginPath(); g.arc(CW * 0.5 + Math.cos(an) * (230 + k * 105), CH * 1.02 + Math.sin(an) * (90 + k * 62), 9 + r(k + 9) * 13, 0, TAU); g.fill(); } g.beginPath(); g.arc(CW * 0.5, CH * 1.04, 130, 0, TAU); g.fill(); }
    if (a.m === 'alineados') { let x = 60; for (let k = 0; k < 8; k++) { const q = 18 + r(k) * 52; x += q; g.globalAlpha = 0.95; g.beginPath(); g.arc(x, CH - 100, q, 0, TAU); g.fill(); x += q + 26; } g.globalAlpha = 0.5; g.fillRect(0, CH - 102, CW, 4); }
    if (a.m === 'barrido') { g.globalAlpha = 0.16; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(CW * 0.5, CH + 40); g.arc(CW * 0.5, CH + 40, 900, -Math.PI + k * 0.46, -Math.PI + k * 0.46 + 0.2); g.fill(); } g.globalAlpha = 1; g.beginPath(); g.arc(CW * 0.5, CH + 40, 120, 0, TAU); g.fill(); }
    if (a.m === 'estela') { for (let k = 0; k < 26; k++) { g.globalAlpha = 0.15 + 0.5 * r(k); const y = CH * 0.55 + r(k + 40) * CH * 0.42, w = 200 + r(k + 80) * 700; g.fillRect(CW * 0.92 - w, y, w, 3 + r(k + 5) * 8); } g.globalAlpha = 1; g.beginPath(); g.arc(CW * 0.9, CH * 0.78, 54, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    let s = a.t.length > 1 ? 190 : 230; do { g.font = `400 ${s}px Michroma, sans-serif`; s -= 6; } while (Math.max(...a.t.map((q) => g.measureText(q).width)) > CW * 0.86);
    a.t.forEach((q, k) => g.fillText(q, CW / 2, (a.t.length > 1 ? 120 : 200) + k * s * 1.12));
    s = 54; do { g.font = `500 ${s}px "IBM Plex Mono", monospace`; s -= 2; } while (g.measureText(a.p).width > CW * 0.84); g.fillStyle = as; g.fillText(a.p, CW / 2, a.t.length > 1 ? 412 : 372);
    g.restore(); t.needsUpdate = true;
  });
  pinta(); document.fonts?.load?.('400 100px Michroma').then(pinta).catch(() => {});
  return t;
}

export class Promocion {
  constructor(padre, own, tex, esc) {
    this.uT = { value: 0 }; this.uB = { value: 1 };   // uB: brillo de las vallas (la cabecera las ve de cerca y las baja)
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    const P = [], A = [], C = [], vara = [], col = new THREE.Color();          // A: fase, tamaño, modo (0 onda · 1 bombilla del marco · 2 foco fijo)
    const luz = (p, fase, tam, modo, c, k = 1) => { P.push(p.x, p.y, p.z); A.push(fase, tam * esc, modo); col.set(c).multiplyScalar(k); C.push(col.r, col.g, col.b); };
    // ── Mástiles en abanico ──  [x, y de arranque, inclinación hacia proa, largo, apertura a los lados]
    const M = [[-0.78, 0.16, -0.75, 0.3, 0.1], [-0.64, 0.2, -0.42, 0.42, -0.12], [-0.5, 0.2, -0.24, 0.36, 0.16], [-0.3, 0.2, -0.08, 0.46, -0.1], [0.3, 0.22, 0.12, 0.34, 0.12], [0.5, 0.22, 0.3, 0.4, -0.12], [0.8, 0.12, 0.8, 0.26, 0.08],
      [-0.74, -0.16, -0.7, 0.28, -0.1], [-0.56, -0.2, -0.36, 0.34, 0.12], [0.66, -0.2, 0.5, 0.34, -0.1], [0.84, -0.16, 0.95, 0.24, 0.08]];
    M.forEach(([x, y, inc, l, ab], j) => {
      const s = Math.sign(y), a = V(x, y, 0), d = V(Math.sin(inc), s * Math.cos(inc), ab).normalize(), b = a.clone().addScaledVector(d, l); vara.push(a.x, a.y, a.z, b.x, b.y, b.z);
      const n = Math.round(l * 20); for (let i = 1; i <= n; i++) { const t = i / n; luz(a.clone().addScaledVector(d, l * t), t * 0.7 + j * 0.11, i === n ? 40 : 19, 0, i === n ? 0xffa25c : (i + j) % 3 ? 0xffe9cf : 0xbcd9ff, i === n ? 1.5 : 1); }
    });
    // ── Pantallas en V ──
    const PW = 0.66, PH = PW * CH / CW, tx = carteles(), n = CARTELES.length, filas = Math.ceil(n / 2), pg = new THREE.PlaneGeometry(PW, PH), sm = new THREE.ShaderMaterial({ fog: false, uniforms: { uT: this.uT, uB: this.uB, uTex: { value: tx } },
      vertexShader: `${LOG_V}\nvarying vec2 vU; void main(){ vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader: `${LOG_F}\nuniform sampler2D uTex; uniform float uT, uB; varying vec2 vU;
        vec3 cartel(float k, vec2 u, vec2 dx, vec2 dy){ vec2 e = vec2(0.5, ${(1 / filas).toFixed(5)}), q = vec2(mod(k, 2.0), ${filas - 1}.0 - floor(k / 2.0)); return textureGrad(uTex, (q + clamp(u, 0.004, 0.996)) * e, dx * e, dy * e).rgb; }
        void main(){\n#include <logdepthbuf_fragment>\n vec2 dx = dFdx(vU), dy = dFdy(vU); float c = uT / 7.0, k = mod(floor(c), ${n}.0), f = fract(c), lam = fract(vU.x * 22.0);
          float giro = smoothstep(0.86, 0.98, f - vU.x * 0.06 + 0.03);                                   // cambio por lamas, de un lado al otro
          vec3 t = lam < giro ? cartel(mod(k + 1.0, ${n}.0), vU, dx, dy) : cartel(k, vU, dx, dy);
          float det = clamp(1.0 - fwidth(vU.y) * 60.0, 0.0, 1.0), led = 1.0 - 0.18 * det * (0.5 + 0.5 * cos(vU.y * 377.0));
          gl_FragColor = vec4(t * led * uB * (1.35 + t * 0.55), 1.0); }` });
    const marco = [], caja = (w, h, x, y) => { const g = new THREE.BoxGeometry(w, h, 0.02); g.translate(x, y, -0.013); marco.push(g); };
    caja(PW + 0.045, PH + 0.045, 0, 0); const mm = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.6, metalness: 0.6, fog: false }); own.push(mm, tx, pg, sm, marco[0]);
    for (const s of [1, -1]) {
      const G = new THREE.Group(); G.position.set(-0.02, -0.2 - PH / 2 - 0.05, s * 0.085); G.rotation.set(0.2 * s, s > 0 ? 0 : Math.PI, 0, 'YXZ'); if (s < 0) G.rotation.x = 0.2;      // caen hacia dentro: miran un poco abajo, a la pista
      const a = new THREE.Mesh(marco[0], mm), b = new THREE.Mesh(pg, sm); a.name = b.name = 'NAVE INSIGNIA | pantalla'; a.frustumCulled = b.frustumCulled = false; G.add(a, b); padre.add(G); G.updateMatrix();
      const w = PW / 2 + 0.012, h = PH / 2 + 0.012, L = [], nx = 20, ny = 12; for (let i = 0; i <= nx; i++) L.push([-w + 2 * w * i / nx, h], [w - 2 * w * i / nx, -h]); for (let i = 1; i < ny; i++) L.push([w, h - 2 * h * i / ny], [-w, -h + 2 * h * i / ny]);
      for (const [x, y] of L) luz(V(x, y, 0.006).applyMatrix4(G.matrix), Math.atan2(y / h, x / w) / TAU + 0.5, 15, 1, 0xffdfb0, 0.9);
      for (const x of [-0.24, 0.24]) vara.push(...V(x, h, 0).applyMatrix4(G.matrix).toArray(), x, -0.16, s * 0.04);
    }
    // ── Focos ──  [x, lateral, giro base, vaivén, ritmo, fuerza]
    const L = 1.55, cg = new THREE.CylinderGeometry(0.009, 0.115, L, 28, 1, true); cg.translate(0, -L / 2, 0); own.push(cg);
    this.haces = [[-0.66, 0.05, -0.62, 0.2, 0.31, 1], [-0.5, -0.05, -0.3, 0.16, 0.23, 0.6], [0.6, 0.05, 0.36, 0.17, 0.27, 1], [0.76, -0.05, 0.72, 0.2, 0.19, 0.6]].map(([x, z, g0, am, v, k], i) => {
      const m = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { uT: this.uT, uC: { value: new THREE.Color(i % 2 ? 0x5fa8ff : 0x2f74ff) }, uK: { value: k * 1.15 } },
        vertexShader: `${LOG_V}\nvarying vec3 vN, vP; varying float vL; void main(){ vL = 1.0 - uv.y; vN = normalMatrix * normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vP = mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n}`,
        fragmentShader: `${LOG_F}\nuniform vec3 uC; uniform float uT, uK; varying vec3 vN, vP; varying float vL;
          void main(){\n#include <logdepthbuf_fragment>\n float b = pow(abs(dot(normalize(vN), normalize(vP))), 1.7), l = pow(clamp(1.0 - vL, 0.0, 1.0), 1.5), n = exp(-vL * 9.0);
            float polvo = 0.84 + 0.16 * sin(vL * 23.0 - uT * 0.8) * sin(vL * 8.0 + uT * 0.3); gl_FragColor = vec4((uC * l * polvo + vec3(0.75, 0.88, 1.0) * n) * uK * b, 1.0); }` });
      const me = new THREE.Mesh(cg, m); me.position.set(x, -0.19, z); me.frustumCulled = false; me.renderOrder = 5; me.name = 'NAVE INSIGNIA | foco'; padre.add(me); own.push(m); luz(me.position.clone(), 0, 62, 2, 0xcfe4ff, 1.5);
      return { me, g0, am, v, f: i * 1.9, z };
    });
    // ── Puntos de luz y varas ──
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3));
    const pm = new THREE.ShaderMaterial({ ...add, uniforms: { uT: this.uT, uTex: { value: tex } },
      vertexShader: `${LOG_V}\nattribute vec3 aA, aC; uniform float uT; varying vec3 vC;
        void main(){ float k = 1.0; if (aA.z < 0.5) { float o = fract(uT * 0.22 - aA.x); k = 0.45 + 1.25 * exp(-o * 5.0); } else if (aA.z < 1.5) k = 0.5 + 0.8 * smoothstep(0.75, 1.0, fract(aA.x * 6.0 - uT * 0.5));
          vC = aC * k; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; float px = aA.y * projectionMatrix[1][1] * 540.0 / -mvPosition.z;
          vC *= min(1.0, px / 2.2); gl_PointSize = clamp(px, 2.2, 34.0);      // de lejos no baja de 2 px: pierde brillo, no parpadea
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `${LOG_F}\nuniform sampler2D uTex; varying vec3 vC; void main(){\n#include <logdepthbuf_fragment>\n gl_FragColor = vec4(vC * 1.7, texture2D(uTex, gl_PointCoord).a); }` });
    const pts = new THREE.Points(g, pm); pts.frustumCulled = false; pts.renderOrder = 6; pts.name = 'NAVE INSIGNIA | luces';
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(vara, 3)); const lm = new THREE.LineBasicMaterial({ color: 0x4a5866, fog: false });
    padre.add(pts, new THREE.LineSegments(lg, lm)); own.push(g, pm, lg, lm);
  }
  update(t) {
    this.uT.value = t;
    for (const h of this.haces) h.me.rotation.set(-Math.sign(h.z) * 0.22 + Math.sin(t * h.v * 0.8 + h.f) * 0.12, 0, h.g0 + Math.sin(t * h.v + h.f) * h.am);   // barrido lento, sin cruzarse
  }
}
