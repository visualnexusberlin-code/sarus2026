// Esferas de energía sobre la pista (verde = boost, roja = cohete, azul = mega turbo, púrpura = cohete de doble impacto)
// y cohetes teledirigidos.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const COLORS = { G: new THREE.Color(0.22, 1.0, 0.36), R: new THREE.Color(1.0, 0.1, 0.04), B: new THREE.Color(0.1, 0.5, 1.0), P: new THREE.Color(0.3, 0.0, 0.8), D: new THREE.Color(1.0, 0.62, 0.16) };   // D: turbo doble (HELIX), oro champán

// Dónde va la esfera azul: en el primer tramo de la recta más larga del circuito (devuelve { s, straight } o null).
// «Recta»: tramo donde el radio no baja de 300 m y el rumbo no gira más de 11° en total, sin saltos, vuelo libre,
// obstáculos ni rampas de más del 30 %. Un salto justo al final de la recta suma (se llega a él lanzado).
export function megaSpot(track, opt = {}) {
  const M = CONFIG.mega;
  if (!M || opt.mega === false) return null;
  const F = track.frame();
  const clearAt = (s) => !(track.gapAt && track.gapAt(s) >= 0) && !(track.flightAt && track.flightAt(s) > 0);
  const run = (s0) => {
    let L = 0, turn = 0;
    for (; L < 1600; L += 10) {
      track.sample(s0 + L, F); turn += F.kappa * 10;
      if (Math.abs(F.kappa) > 1 / 300 || Math.abs(turn) > 0.19 || Math.abs(F.tan.y) > 0.3 || !clearAt(s0 + L)) break;
      if (track.obstacles?.some((o) => Math.abs(track.delta(o.s, s0 + L)) < 12)) break;
    }
    return L;
  };
  let best = null;
  if (Number.isFinite(opt.megaAt)) best = { s: track.wrap(opt.megaAt), straight: run(opt.megaAt) };
  else {
    for (let s = 200; s < track.length - 200; s += 20) {
      const L = run(s);
      if (L < M.minStraight) continue;
      const jump = track.gapAt && track.gapAt(s + L + 20) >= 0 ? 200 : 0;
      if (!best || L + jump > best.score) best = { s, straight: L, score: L + jump };
    }
    if (!best) return null;
    best.s += Math.max(60, Math.min(120, best.straight * 0.2));   // ya dentro de la recta: da tiempo a centrarse al salir de la curva
    // si cae junto a una fila de esferas, va 70 m después: primero la fila, luego la azul
    const P = CONFIG.pickups, k = Math.round((best.s - P.firstAt) / P.every), row = P.firstAt + k * P.every;
    if (k >= 0 && Math.abs(best.s - row) < 70 && run(row + 70) >= M.minStraight - 80) best.s = row + 70;
  }
  return best;
}
const PATTERNS = ['GRG', 'GGG', 'RGR', 'GGR', 'GRG', 'RGG', 'GGG', 'GRR'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

function coreMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: color } },
    vertexShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        mat4 mm = modelMatrix * instanceMatrix;
        vec4 wp = mm * vec4(position, 1.0);
        vP = position; vN = normalize(mat3(mm) * normal); vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uTime; uniform vec3 uColor;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        #include <logdepthbuf_fragment>
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float fres = pow(f, 1.8);
        float sw = sin(vP.y * 7.0 + uTime * 3.2 + sin(vP.x * 5.0 + uTime * 2.1) * 1.8) * 0.5 + 0.5;
        float band = pow(sw, 6.0);
        vec3 c = uColor * (0.35 + 2.6 * fres + 1.4 * band) + vec3(1.0) * pow(f, 6.0) * 0.8;
        gl_FragColor = vec4(c * 1.6, 1.0);
      }`,
  });
}

function haloMaterial(color, size) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uColor: { value: color }, uSize: { value: size }, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float uSize; varying vec2 vUv;
      void main(){
        mat4 mm = modelMatrix * instanceMatrix;
        float sc = length(mm[0].xyz);
        vec4 c = viewMatrix * mm * vec4(0.0, 0.0, 0.0, 1.0);
        c.xy += position.xy * uSize * sc;
        vUv = uv;
        gl_Position = projectionMatrix * c;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
      void main(){
        #include <logdepthbuf_fragment>
        float r = length(vUv - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - r), 2.4) * (0.8 + 0.2 * sin(uTime * 5.0));
        gl_FragColor = vec4(uColor * a * 1.3, 1.0);
      }`,
  });
}

export class Pickups {
  constructor(scene, track, opt = {}) {
    this.track = track;
    const C = CONFIG.pickups;
    this.items = [];
    let k = 0;
    for (let s = C.firstAt; s < track.length - 160; s += C.every, k++) {
      if (track.gapAt && [0, 30, -30].some((d) => track.gapAt(s + d) >= 0)) continue;   // nada en el aire de los saltos
      if (track.flightAt && [0, 30, -30].some((d) => track.flightAt(s + d) > 0)) continue;   // ni en el vuelo libre
      if (track.obstacles?.some((o) => Math.abs(track.delta(o.s, s)) < 40)) continue;   // ni junto a columnas y prensas
      const pat = PATTERNS[k % PATTERNS.length];
      const wq = Math.min(1, track.wAt ? track.wAt(s) : 1);
      C.lanes.forEach((x, i) => this.items.push({ s, x: x * wq, type: pat[i], active: true, t: 0, pop: 1, seed: Math.random() * 10 }));
    }
    // esfera azul de mega turbo: una, en el centro, al principio de la recta más larga
    this.mega = megaSpot(track, opt);
    if (this.mega) this.items.push({ s: this.mega.s, x: 0, type: 'B', big: 1.7, active: true, t: 0, pop: 1, seed: Math.random() * 10 });
    // esfera púrpura (cohete de doble impacto): una; en cada carrera ocupa el sitio de una roja (placeHeavy)
    this.heavyItem = null;
    if (CONFIG.heavy && opt.heavy !== false && this.items.some((i) => i.type === 'R')) {
      this.heavyItem = { s: 0, x: 0, type: 'P', big: 1.2, active: true, t: 0, pop: 1, seed: Math.random() * 10 };
      this.items.push(this.heavyItem);
    }
    // filas de tres azules (ÍO): el circuito las pide en track.megaRows (s); sustituyen a la fila normal que caiga ahí
    for (const ms of track.megaRows || []) {
      this.items = this.items.filter((i) => Math.abs(track.delta(i.s, ms)) > 26);
      const wq = Math.min(1, track.wAt ? track.wAt(ms) : 1);
      for (const x of C.lanes) this.items.push({ s: ms, x: x * wq, type: 'B', big: 1.35, active: true, t: 0, pop: 1, seed: Math.random() * 10, row: true });
    }
    // filas de tres esferas doradas: turbo doble (HELIX). Reaparecen enseguida para que varios pilotos lo cojan y se forme cabeza
    for (const ms of track.doubleRows || []) {
      this.items = this.items.filter((i) => Math.abs(track.delta(i.s, ms)) > 26);
      const wq = Math.min(1, track.wAt ? track.wAt(ms) : 1);
      for (const x of C.lanes) this.items.push({ s: ms, x: x * wq, type: 'D', big: 1.6, active: true, t: 0, pop: 1, seed: Math.random() * 10, row: true });
    }
    // filas con cohetes de doble impacto (CASSINI): púrpura a los lados y verde en el centro; vuelven a los 20 s
    for (const ms of track.heavyRows || []) {
      this.items = this.items.filter((i) => Math.abs(track.delta(i.s, ms)) > 26);
      const wq = Math.min(1, track.wAt ? track.wAt(ms) : 1);
      C.lanes.forEach((x, i) => this.items.push({ s: ms, x: x * wq, type: i === 1 ? 'G' : 'P', big: i === 1 ? 1 : 1.2, active: true, t: 0, pop: 1, seed: Math.random() * 10, row: i !== 1 }));
    }
    this.megaRespawn = track.megaRespawn;
    this.types = ['G', 'R', ...(this.mega || track.megaRows?.length ? ['B'] : []), ...(this.heavyItem || track.heavyRows?.length ? ['P'] : []), ...(track.doubleRows?.length ? ['D'] : [])];
    this.meshes = {};
    const geo = new THREE.IcosahedronGeometry(1.25, 3);
    const quad = new THREE.PlaneGeometry(1, 1);
    const ring = new THREE.TorusGeometry(1.85, 0.045, 6, 48);
    for (const type of this.types) {
      const list = this.items.filter((i) => i.type === type);
      const core = new THREE.InstancedMesh(geo, coreMaterial(COLORS[type]), list.length);
      const halo = new THREE.InstancedMesh(quad, haloMaterial(COLORS[type], 11), list.length);
      const rings = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: COLORS[type].clone().multiplyScalar(3), fog: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), list.length);
      const rings2 = type === 'D' ? new THREE.InstancedMesh(ring, rings.material, list.length) : null;   // segundo aro cruzado: el icono del turbo doble
      for (const m of [core, halo, rings, rings2].filter(Boolean)) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
      list.forEach((it, i) => { it.idx = i; });
      this.meshes[type] = { core, halo, rings, rings2, list };
    }
    this.F = track.frame();
    this.t = 0;
    this.placeHeavy();
    this.update(0, []);
  }

  reset() { for (const it of this.items) { it.active = true; it.t = 0; it.pop = 1; } this.placeHeavy(); }

  // La púrpura sustituye a una roja distinta en cada carrera: casi siempre en un carril lateral (hay que ir a por ella),
  // nunca en las dos primeras filas (el pelotón aún va junto) ni pegada a la esfera azul.
  placeHeavy() {
    const h = this.heavyItem; if (!h) return;
    if (h.of) h.of.replaced = false;
    const C = CONFIG.pickups, tr = this.track;
    const ok = this.items.filter((i) => i.type === 'R' && i.s > C.firstAt + C.every * 1.5 && !(this.mega && Math.abs(tr.delta(i.s, this.mega.s)) < 90));
    const reds = ok.length ? ok : this.items.filter((i) => i.type === 'R');
    const side = reds.filter((i) => Math.abs(i.x) > 1), mid = reds.filter((i) => Math.abs(i.x) <= 1);
    const pool = side.length && (!mid.length || Math.random() < (CONFIG.heavy.side ?? 0.85)) ? side : mid.length ? mid : reds;
    const r = pool[Math.floor(Math.random() * pool.length)];
    h.of = r; r.replaced = true; h.s = r.s; h.x = r.x;
  }

  nearestAhead(ship, range, wantRed) {
    let best = null, bd = Infinity;
    for (const it of this.items) {
      if (!it.active || it.replaced || (it.branch || null) !== (ship.branch || null) || (it.type === 'R' && !wantRed) || (it.type === 'P' && (ship.heavy || !wantRed))) continue;
      const d = this.track.delta(ship.s, it.s);
      if (d > 12 && d < range) {
        const score = d + Math.abs(it.x - ship.x) * 4 - (it.type === 'D' ? 80 : it.type === 'B' ? 60 : it.type === 'G' ? 15 : 0);
        if (score < bd) { bd = score; best = it; }
      }
    }
    return best;
  }

  update(dt, ships, onPick) {
    this.t += dt;
    const tr = this.track, respawn = CONFIG.pickups.respawn, megaRespawn = this.megaRespawn ?? CONFIG.mega?.respawn ?? respawn;
    for (const it of this.items) {
      if (it.replaced) continue;
      if (!it.active) { it.t -= dt; if (it.t <= 0) { it.active = true; it.pop = 0; } continue; }
      it.pop = Math.min(1, it.pop + dt * 2.5);
      for (const sh of ships) {
        if (sh.dead > 0 || (it.branch || null) !== (sh.branch || null)) continue;   // ÍO: cada ruta tiene sus esferas
        const d = tr.delta(sh.s, it.s);
        const big = it.big || 1;
        if (Math.abs(d) < sh.length * 0.5 + 1.2 * big && Math.abs(sh.x - it.x) < sh.halfWidthGeo + 1.3 * big) {
          it.active = false; it.t = it.type === 'D' ? (this.track.doubleRespawn ?? 0.9) : it.type === 'B' ? megaRespawn : it.type === 'P' ? (it.row ? 20 : CONFIG.heavy?.respawn ?? 45) : respawn;
          onPick?.(sh, it);
          break;
        }
      }
    }
    for (const type of this.types) {
      const { core, halo, rings, rings2, list } = this.meshes[type];
      core.material.uniforms.uTime.value = this.t;
      halo.material.uniforms.uTime.value = this.t;
      for (const it of list) {
        tr.sample(it.s, this.F);
        const sc = it.active && !it.replaced ? (1 - Math.pow(1 - it.pop, 3)) * (1 + 0.06 * Math.sin(this.t * 4 + it.seed)) * (it.big || 1) : 0;
        _v.copy(this.F.pos).addScaledVector(this.F.right, it.x).addScaledVector(this.F.up, (it.big ? 3.1 : 2.3) + Math.sin(this.t * 1.8 + it.seed) * 0.25);
        _q.setFromAxisAngle(this.F.up, this.t * 1.3 + it.seed);
        _m.compose(_v, _q, _s.setScalar(Math.max(sc, 1e-4)));
        core.setMatrixAt(it.idx, _m); halo.setMatrixAt(it.idx, _m);
        _q.setFromEuler(new THREE.Euler(Math.PI / 2 + Math.sin(this.t + it.seed) * 0.5, this.t * 2 + it.seed, 0));
        _m.compose(_v, _q, _s.setScalar(Math.max(sc, 1e-4)));
        rings.setMatrixAt(it.idx, _m);
        if (rings2) { _q.setFromEuler(new THREE.Euler(Math.sin(this.t + it.seed) * 0.5, -this.t * 2 - it.seed, Math.PI / 2)); rings2.setMatrixAt(it.idx, _m.compose(_v, _q, _s)); }
      }
      core.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
      if (rings2) rings2.instanceMatrix.needsUpdate = true;
    }
  }
}

// ── Cohetes ──
export class Missiles {
  constructor(scene, track, fx) {
    this.scene = scene; this.track = track; this.fx = fx;
    this.list = [];
    this.F = track.frame();
    const body = new THREE.CylinderGeometry(0.11, 0.14, 1.3, 10); body.rotateX(Math.PI / 2);
    this.bodyGeo = body;
    this.bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: 0.6, roughness: 0.4, emissive: 0xff2a0a, emissiveIntensity: 0.6 });
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,190,120,0.9)'); gr.addColorStop(1, 'rgba(255,60,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.flameTex = new THREE.CanvasTexture(c);
    this.flashes = [];
    // todo precreado: ni materiales nuevos ni shaders que compilar en mitad de la carrera
    this.flameMat = new THREE.SpriteMaterial({ map: this.flameTex, color: new THREE.Color(6, 3, 1.4), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.flashPool = Array.from({ length: 12 }, () => {
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flameTex, color: new THREE.Color(8, 4, 1.8), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
      spr.visible = false; spr.frustumCulled = false; this.scene.add(spr); return spr;
    });
    this.flashI = 0;
    // cohete de doble impacto: mismo programa de shader que el normal (solo cambian colores), así no compila nada en carrera
    this.bodyMatP = this.bodyMat.clone(); this.bodyMatP.color.set(0x140a22); this.bodyMatP.emissive.set(0x7a12ff); this.bodyMatP.emissiveIntensity = 1.1;
    this.flameMatP = this.flameMat.clone(); this.flameMatP.color.setRGB(3.2, 0.9, 7);
    this.colN = new THREE.Color(8, 4, 1.8); this.colP = new THREE.Color(4.5, 1.2, 9);
  }

  reset() { for (const m of this.list) this.scene.remove(m.obj); this.list.length = 0; }

  fire(owner, ships) {
    if (owner.ammo <= 0) return false;
    owner.ammo--;
    const heavy = owner.heavy > 0; if (heavy) owner.heavy = 0;
    // objetivo: la nave más cercana por delante (hasta 450 m)
    let target = null, bd = Infinity;
    for (const o of ships) {
      if (o === owner || o.dead > 0 || o.invuln > 0 || (o.branch || null) !== (owner.branch || null)) continue;   // ÍO: solo blancos de su misma ruta
      const d = this.track.delta(owner.s, o.s);
      // firma mínima (PHANTOM): solo se fija a corta distancia y cuesta más elegirla como blanco
      const st = o.C?.stealth ? 1 : 0;
      if (d > 4 && d < (st ? 240 : 450)) { const sc = d + Math.abs(o.x - owner.x) * 6 + st * 140; if (sc < bd) { bd = sc; target = o; } }
    }
    const obj = new THREE.Group();
    obj.add(new THREE.Mesh(this.bodyGeo, heavy ? this.bodyMatP : this.bodyMat));
    const flame = new THREE.Sprite(heavy ? this.flameMatP : this.flameMat);
    flame.scale.set(1.6, 1.6, 1); flame.position.z = -0.9;
    obj.add(flame);
    if (heavy) { obj.scale.setScalar(1.7); flame.scale.set(2.2, 2.2, 1); }
    this.scene.add(obj);
    this.list.push({ obj, owner, target, s: owner.s + owner.length * 0.6, x: owner.x, v: Math.max(owner.v + 55, 120), life: 4.5, h: 1.3, heavy, charges: heavy ? 2 : 1, skip: null, route: owner.branch || null });
    return true;
  }

  update(dt, ships, onHit) {
    const tr = this.track;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i];
      m.life -= dt;
      m.v = Math.min(270, m.v + 120 * dt);
      // ÍO: un cohete disparado en un ramal lo sigue hasta que vuelve a la ruta principal
      if (m.route && tr.delta(m.route.sB, m.s) >= 0) { m.x += m.route.offB; m.route = null; }
      const mt = m.route ? m.route.view : tr;
      m.s = tr.wrap(m.s + m.v * dt * (mt.ratio || 1));
      if (m.target && (m.target.branch || null) !== m.route) m.target = null;
      if (m.target) {
        const d = tr.delta(m.s, m.target.s);
        if (d < -6) m.target = null;
        else m.x += THREE.MathUtils.clamp(m.target.x - m.x, -1, 1) * 42 * dt;
      }
      let pos;
      if (mt.flight && mt.flightAt(m.s) > 0) { this._pl = this._pl || { pos: new THREE.Vector3(), up: new THREE.Vector3(), right: new THREE.Vector3() };
        mt.place(m.s, m.x, m.h, this.F, this._pl); pos = _v.copy(this._pl.pos); }
      else { mt.sample(m.s, this.F); pos = _v.copy(this.F.pos).addScaledVector(this.F.right, m.x).addScaledVector(this.F.up, m.h); }
      m.obj.position.copy(pos);
      m.obj.lookAt(pos.clone().add(this.F.tan));
      // estela
      this.fx.sparks.pool.emit(pos, this.F.tan.clone().multiplyScalar(-20), 0.35, 0.35, 0.08, 2, 0);
      if (Math.random() < 0.7) this.fx.smoke?.emit(pos, this.F.up.clone().multiplyScalar(1.5), 1.6, 0.8, 4, 0.8, 0.5);
      // impacto
      let hit = null;
      for (const o of ships) {
        if ((o === m.owner && m.life > 4.2) || o.out || o === m.skip || (o.branch || null) !== m.route) continue;
        if (Math.abs(tr.delta(m.s, o.s)) < 3 && Math.abs(o.x - m.x) < 2.1) { hit = o; break; }
      }
      const wall = Math.abs(m.x) > Math.max(15.6 * (mt.isBranch ? mt.wAt(m.s) : 1), (mt.flightAt ? mt.flightAt(m.s) : 0) * (mt.flightR || 26) * 1.92 + 1);
      if (hit || wall || m.life <= 0) {
        this.explode(pos, !!hit, m.heavy);
        if (hit) {
          // Doble impacto: tras el primer blanco, la segunda carga sigue hacia la nave siguiente; si no hay ninguna a su alcance,
          // las dos cargas estallan en la misma nave (dos puntos de blindaje).
          let next = null;
          if (m.charges > 1) {
            let bd = CONFIG.heavy?.reach ?? 320;
            for (const o of ships) {
              if (o === hit || o === m.owner || o.out || o.dead > 0 || o.invuln > 0 || (o.branch || null) !== (hit.branch || null)) continue;
              const d = tr.delta(hit.s, o.s);
              if (d > 3 && d < bd) { bd = d; next = o; }
            }
          }
          const n = next ? 1 : m.charges;
          const r = hit.hit(n);
          if (r) onHit?.(m.owner, hit, r, pos.clone(), { heavy: m.heavy, double: n > 1, chain: !!next, second: m.heavy && m.charges === 1 });
          if (next) { m.charges = 1; m.skip = hit; m.target = next; m.life = 3.6; m.v = Math.max(m.v, 200); continue; }
        }
        this.scene.remove(m.obj);
        this.list.splice(i, 1);
      }
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i]; f.t += dt;
      const k = f.t / 0.45;
      f.spr.scale.setScalar(4 + k * 14);
      f.spr.material.opacity = Math.max(0, 1 - k);
      if (k >= 1) { f.spr.visible = false; this.flashes.splice(i, 1); }
    }
  }

  explode(pos, big, heavy = false) {
    this.fx.sparks.burst(pos, _v.set(0, 0.3, 0), big ? 70 : 25, big ? 22 : 12);
    for (let k = 0; k < (big ? 14 : 5); k++) {
      const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(10);
      this.fx.smoke?.emit(pos, d, 1.6 + Math.random(), 2, 9, 1.2, 1.5);
    }
    const spr = this.flashPool[this.flashI++ % this.flashPool.length];
    const old = this.flashes.findIndex((f) => f.spr === spr); if (old >= 0) this.flashes.splice(old, 1);
    spr.position.copy(pos); spr.visible = true; spr.scale.setScalar(4); spr.material.opacity = 1;
    spr.material.color.copy(heavy ? this.colP : this.colN);
    this.flashes.push({ spr, t: 0 });
  }
}
