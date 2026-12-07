// Hologramas del Atlas (2266): piezas de archivo proyectadas en un pequeño visor propio.
// Material: borde fresnel + líneas de barrido + parpadeo leve, aditivo, en cian de proyector.
import * as THREE from 'three';

const VS = /* glsl */`varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = /* glsl */`uniform float uT; uniform vec3 uC; uniform float uA; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ float f = pow(1.0 - abs(dot(normalize(vN), vV)), 2.0);
    float scan = 0.65 + 0.35 * sin(vW.y * 38.0 - uT * 4.0);
    float flick = 0.92 + 0.08 * sin(uT * 23.0) * sin(uT * 7.3);
    gl_FragColor = vec4(uC * (0.12 + f * 1.1) * scan * flick, (0.1 + f * 0.8) * uA); }`;

function holoMat(uni, a = 1, col = 0x7fe8ff) {
  return new THREE.ShaderMaterial({ uniforms: { uT: uni.uT, uC: { value: new THREE.Color(col) }, uA: { value: a } }, vertexShader: VS, fragmentShader: FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
}
const lineMat = (o = 0.55, col = 0x9ff0ff) => new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
const edges = (g, o, col) => new THREE.LineSegments(new THREE.EdgesGeometry(g, 18), lineMat(o, col));

// ── ANTARES · filtro de muestreo de un transporte polar de Encélado; un grano expulsado acaba en el anillo E ──
function antares(root, uni) {
  const filt = new THREE.Group(); root.add(filt);
  const body = new THREE.CylinderGeometry(1, 1, 0.42, 48, 1, true); filt.add(new THREE.Mesh(body, holoMat(uni, 0.9)));
  for (const y of [-0.21, 0.21]) { const r = new THREE.TorusGeometry(1.02, 0.035, 8, 64); r.rotateX(Math.PI / 2); r.translate(0, y, 0); filt.add(new THREE.Mesh(r, holoMat(uni))); }
  // malla del filtro (anillos y radios)
  const pts = [];
  for (let k = 1; k <= 6; k++) { const rr = k / 6.4; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, b = (i + 1) / 64 * Math.PI * 2; pts.push(Math.cos(a) * rr, 0.2, Math.sin(a) * rr, Math.cos(b) * rr, 0.2, Math.sin(b) * rr); } }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(0, 0.2, 0, Math.cos(a) * 0.94, 0.2, Math.sin(a) * 0.94); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); filt.add(new THREE.LineSegments(mg, lineMat(0.35)));
  // escarcha en el borde: cristales sobre la mitad expuesta
  const fr = []; for (let i = 0; i < 420; i++) { const a = Math.random() * Math.PI * 1.3 - 0.3, r = 0.8 + Math.random() * 0.24; fr.push(Math.cos(a) * r, 0.2 + Math.random() * 0.05, Math.sin(a) * r); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fr, 3));
  filt.add(new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xe8fbff, size: 0.035, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
  filt.rotation.x = 0.55; filt.position.set(0, -0.55, 0.6);
  // al fondo: Encélado con su penacho y el anillo E, ancho y tenue
  const sys = new THREE.Group(); sys.position.set(0, 0.7, -2.4); root.add(sys);
  const enc = new THREE.SphereGeometry(0.22, 24, 16); sys.add(new THREE.Mesh(enc, holoMat(uni))); sys.add(edges(new THREE.IcosahedronGeometry(0.225, 1), 0.25));
  const ring = new THREE.RingGeometry(1.3, 2.5, 96, 4); ring.rotateX(-Math.PI / 2 + 0.25); sys.add(new THREE.Mesh(ring, holoMat(uni, 0.4)));
  const orb = new THREE.TorusGeometry(1.75, 0.006, 4, 128); orb.rotateX(Math.PI / 2 - 0.25); sys.add(new THREE.Mesh(orb, holoMat(uni, 0.6)));
  const encPos = new THREE.Vector3(1.75, 0, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.25 + 0); sys.children[0].position.copy(encPos); sys.children[1].position.copy(encPos);
  const pl = []; for (let i = 0; i < 240; i++) { const h = Math.random(), s = h * 0.5; pl.push(encPos.x + (Math.random() - 0.5) * s, encPos.y - 0.22 - h * 0.9, encPos.z + (Math.random() - 0.5) * s); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pl, 3));
  sys.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbff6ff, size: 0.02, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
  // el grano: sale del polo sur y se queda en el anillo
  const path = new THREE.CatmullRomCurve3([encPos.clone().add(new THREE.Vector3(0, -0.25, 0)), encPos.clone().add(new THREE.Vector3(0.1, -0.8, 0.2)), new THREE.Vector3(1.4, -0.25, 1.1), new THREE.Vector3(0.2, -0.05, 2.0), new THREE.Vector3(-1.6, 0.18, 1.2)]);
  const tg = new THREE.TubeGeometry(path, 80, 0.014, 5); sys.add(new THREE.Mesh(tg, holoMat(uni, 1.0, 0xffc27a)));
  const grain = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending })); sys.add(grain);
  return (t) => { filt.rotation.y = t * 0.35; sys.rotation.y = t * 0.08; grain.position.copy(path.getPointAt((t * 0.12) % 1)); };
}

// ── TÍPHARES · entrada de obra, 2266: la plataforma de adaptación en montaje final y la ciudad-flor aún en plano ──
function tiphares(root, uni) {
  const g = new THREE.Group(); root.add(g); g.position.y = -0.2;
  const ringG = new THREE.TorusGeometry(1.15, 0.09, 12, 96); ringG.rotateX(Math.PI / 2); g.add(new THREE.Mesh(ringG, holoMat(uni)));
  const deck = new THREE.CylinderGeometry(0.62, 0.7, 0.12, 48, 1); g.add(new THREE.Mesh(deck, holoMat(uni, 0.9)));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6); sp.rotateZ(Math.PI / 2); sp.translate(0.92, 0, 0); sp.rotateY(a); g.add(new THREE.Mesh(sp, holoMat(uni, 0.8))); }
  const col = new THREE.CylinderGeometry(0.08, 0.14, 1.3, 16, 1, true); col.translate(0, 0.7, 0); g.add(new THREE.Mesh(col, holoMat(uni)));
  // pétalos: tres ya montados (sólidos), el resto solo en plano (alambre discontinuo)
  const petal = () => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.36 + 0.02, t * 1.5)); } return new THREE.LatheGeometry(pts, 16, 0, Math.PI); };
  for (let i = 0; i < 8; i++) {
    const p = petal(); p.scale(1.15, 1.05, 0.35); p.rotateX(0.95); p.translate(0, 0.06, 0.55); p.rotateY(i / 8 * Math.PI * 2);
    if (i < 3) g.add(new THREE.Mesh(p, holoMat(uni, 0.75)));
    else { const e = new THREE.LineSegments(new THREE.WireframeGeometry(p), new THREE.LineDashedMaterial({ color: 0x7fe8ff, dashSize: 0.04, gapSize: 0.05, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })); e.computeLineDistances(); g.add(e); }
  }
  // grúa de montaje junto a los pétalos pendientes
  const cr = new THREE.Group(); const mast = new THREE.BoxGeometry(0.03, 1.1, 0.03); mast.translate(0, 0.55, 0); cr.add(edges(mast, 0.8));
  const jib = new THREE.BoxGeometry(0.8, 0.03, 0.03); jib.translate(0.3, 1.1, 0); cr.add(edges(jib, 0.8)); cr.position.set(-0.9, 0.05, -0.5); g.add(cr);
  // capa de nubes (rejilla curva) y perfil de altitud
  const cl = new THREE.Group(); cl.position.y = -0.75; g.add(cl);
  for (let k = 1; k <= 7; k++) { const c = new THREE.TorusGeometry(k * 0.42, 0.004, 3, 96); c.rotateX(Math.PI / 2); cl.add(new THREE.Mesh(c, holoMat(uni, 0.5 - k * 0.05, 0xffc89a))); }
  const ax = new THREE.Group(); ax.position.set(2.0, -0.75, 0); root.add(ax);
  const ap = [0, 0, 0, 0, 2.1, 0]; for (let k = 0; k <= 5; k++) ap.push(0, k * 0.42, 0, 0.1, k * 0.42, 0);
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); ax.add(new THREE.LineSegments(ag, lineMat(0.6, 0xffd2a8)));
  const mk = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending })); mk.position.set(0, 0.62 + 0.2, 0); ax.add(mk);
  return (t) => { g.rotation.y = t * 0.18; cr.rotation.y = Math.sin(t * 0.7) * 0.6; mk.scale.setScalar(1 + 0.3 * Math.sin(t * 3)); };
}

const KINDS = { antares, tiphares };

// monta el holograma en un canvas; devuelve una función para desmontarlo
export function mountHolo(canvas, kind) {
  const make = KINDS[kind]; if (!make) return () => {};
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return () => {}; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 50); cam.position.set(0, 0.9, 6.2); cam.lookAt(0, 0.05, 0);
  const uni = { uT: { value: 0 } }, upd = make(sc, uni);
  let raf = 0, t0 = performance.now(), alive = true;
  const size = () => { const w = canvas.clientWidth || 320, h = canvas.clientHeight || 220; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const loop = () => { if (!alive) return; size(); const t = (performance.now() - t0) / 1000; uni.uT.value = t; upd(t); r.render(sc, cam); raf = requestAnimationFrame(loop); };
  loop();
  return () => { alive = false; cancelAnimationFrame(raf); sc.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); r.dispose(); r.forceContextLoss?.(); };
}

// ── Cajón de escudería: la nave del hangar proyectada en holograma, con su logo y la plataforma del proyector ──
// node: el modelo de la nave (se comparte su geometría: no se libera al cerrar) · logo: función que devuelve las formas del logo o null
export function mountShipHolo(canvas, node, { color = 0x7fe8ff, logo = null } = {}) {
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return () => {}; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60); cam.position.set(0, 1.35, 5.6); cam.lookAt(0, 0.15, 0);
  const uni = { uT: { value: 0 } }, own = [];
  const mat = (a, col) => { const m = holoMat(uni, a, col); own.push(m); return m; };
  const tint = (Array.isArray(color) ? new THREE.Color().fromArray(color) : new THREE.Color(color)).lerp(new THREE.Color(0x7fe8ff), 0.45).getHex();
  const ship = new THREE.Group(); sc.add(ship);
  if (node) {
    node.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), box = new THREE.Box3();
    const body = mat(0.85, tint), lm = lineMat(0.28, tint); own.push(lm);
    node.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position || o.material?.blending === THREE.AdditiveBlending || o.renderOrder === 2) return;
      const m = new THREE.Mesh(o.geometry, body); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); m.userData.shared = true; ship.add(m);
      o.geometry.computeBoundingBox?.(); box.union(o.geometry.boundingBox.clone().applyMatrix4(m.matrix));
      if (o.geometry.attributes.position.count < 60000) { const eg = new THREE.EdgesGeometry(o.geometry, 30); const e = new THREE.LineSegments(eg, lm); e.matrixAutoUpdate = false; e.matrix.copy(m.matrix); ship.add(e); }
    });
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), k = 4.0 / Math.max(s.x, s.z, 0.001);
    ship.children.forEach((o) => { o.matrix.premultiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)).premultiply(new THREE.Matrix4().makeScale(k, k, k)); });
  }
  // plataforma del proyector: anillos y radios
  const base = new THREE.Group(); base.position.y = -0.75; sc.add(base);
  for (const [rr, a] of [[1.9, 0.5], [1.55, 0.3], [1.2, 0.22]]) { const g = new THREE.TorusGeometry(rr, 0.01, 4, 96); g.rotateX(Math.PI / 2); base.add(new THREE.Mesh(g, mat(a, tint))); }
  const sp = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; sp.push(Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25, Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const sl = lineMat(0.25, tint); own.push(sl); base.add(new THREE.LineSegments(sg, sl));
  // haz de proyección
  const cone = new THREE.CylinderGeometry(1.9, 0.6, 1.4, 48, 1, true); cone.translate(0, 0.7, 0); const cm = holoMat(uni, 0.12, tint); own.push(cm); base.add(new THREE.Mesh(cone, cm));
  // barrido: un plano fino que recorre la nave
  const sw = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.006, 3, 96), mat(0.9, 0xbff6ff)); sw.rotation.x = Math.PI / 2; sc.add(sw);
  // logo de la casa, flotando detrás
  let lg = null;
  if (logo) { try { const g = new THREE.ShapeGeometry(logo(), 10); lg = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    own.push(lg.material); lg.scale.setScalar(0.5); lg.position.set(0, 1.3, -1.6); sc.add(lg);
    const eg = new THREE.EdgesGeometry(g); const el = new THREE.LineSegments(eg, lineMat(0.75, tint)); own.push(el.material); lg.add(el); } catch (e) { lg = null; } }
  let raf = 0, alive = true; const t0 = performance.now();
  const size = () => { const w = canvas.clientWidth || 320, h = canvas.clientHeight || 220; r.setSize(w, h, false); cam.aspect = w / h; const k = Math.max(1, 2.0 / cam.aspect); cam.position.set(0, 1.35 * k, 5.6 * k); cam.lookAt(0, 0.15, 0); cam.updateProjectionMatrix(); };
  const loop = () => { if (!alive) return; size(); const t = (performance.now() - t0) / 1000; uni.uT.value = t;
    ship.rotation.y = t * 0.35; ship.position.y = 0.05 * Math.sin(t * 1.3); sw.position.y = -0.55 + ((t * 0.45) % 1) * 1.3; sw.material.uniforms.uA.value = 0.9 * Math.sin(((t * 0.45) % 1) * Math.PI);
    if (lg) lg.rotation.y = Math.sin(t * 0.4) * 0.5;
    r.render(sc, cam); raf = requestAnimationFrame(loop); };
  loop();
  return () => { alive = false; cancelAnimationFrame(raf);
    sc.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); });
    own.forEach((m) => m.dispose?.()); r.dispose(); r.forceContextLoss?.(); };
}
