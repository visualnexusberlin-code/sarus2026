// HELIX · Ganímedes (dic. 2026). Hábitat toroidal en rotación en órbita de Ganímedes: metrópoli en la cara interior
// del anillo, viaducto de grafito que cruza la ciudad y un loop de 360° que sube hacia el eje del tubo.
// Ciudad, ruta, cubiertas, haces de luz y vapor vienen del prototipo HELIX 06 de Dear (Three.js r128, visor propio);
// aquí se integran en el juego (r170): el tablero, los muros, las esferas y la física son los de SARUS.
//
// Coordenadas de estación (las del prototipo): anillo en el plano YZ, eje de giro paralelo a X por (0, R, 0).
// El mundo del juego es la estación girada sobre X para que la parrilla quede horizontal (Q).
// La gravedad apunta hacia fuera del eje (rotación): la pista calcula pendiente y rasante contra esa vertical, y en
// el loop la vertical es la del propio tablero (track.js: upAt / gravUp; cámara: camTrackUp).
// El giro se ve en el cielo: Júpiter, Ganímedes y las estrellas pasan por las aberturas (0,033 rad/s, una vuelta
// cada 3 min 10 s). La luz del sol queda fija respecto a la ciudad, como en el prototipo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Track } from './track.js';
import { DECK_SOLID } from './deckprofile.js';
import { deckMaterial, guardMaterial, reflectorMaterial, amberGuideMaterial } from './dressing.js';
import { LITE } from './quality.js';
import { CIUDAD2 } from './salas.js';
import { buildRaceRings } from './rings.js';
import { jupiterMap } from './europa.js';

// ?ciudad2 (Dear, 17 dic. 2026; activo por defecto, ver salas.js): salas con profundidad tras el vidrio, ritmo de luces y torres cilíndricas. Solo calidad completa.
// Idea tomada de Prithvi-Web/cinematic-city-blender (MIT); shader escrito de nuevo para el juego.
const R = 36000 / (2 * Math.PI), XA = new THREE.Vector3(1, 0, 0), SPIN = 0.033;
const SUN_ST = new THREE.Vector3(-0.84, 0.49, 0.28).normalize();     // sol en coordenadas de estación (prototipo)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ── Ruta (prototipo HELIX 06): nodos en coordenadas «planas» (x, y, s) y curvatura del anillo ──
const bend = (p) => { const a = p.z / R, r = R - p.y; return p.set(p.x, R - r * Math.cos(a), r * Math.sin(a)); };
const flat = (p) => new THREE.Vector3(p.x, R - Math.hypot(R - p.y, p.z), R * Math.atan2(p.z, R - p.y));
let _route = null;
function route() {
  if (_route) return _route;
  const V = THREE.Vector3, pi = Math.PI;
  // Mirador (Dear, 16 dic.): la pista sale del anillo por una bahía del costado al sol, da la vuelta por fuera con Júpiter
  // y Ganímedes delante (están cerca del eje de giro, así que siempre quedan hacia ahí) y vuelve a entrar por la bahía
  // siguiente. Cruza el casco entre costillas (z final −1875 y −2250). ?rutavieja deja la ruta anterior para comparar.
  const old = typeof location !== 'undefined' && new URLSearchParams(location.search).has('rutavieja');
  const side = old ? [[-690, -291, -2020], [-630, -173, -2310]]
    : [[-860, -432, -1940], [-1150, -402, -2003], [-1390, -365, -1975], [-1610, -320, -2040], [-1715, -290, -2205], [-1610, -255, -2370], [-1390, -225, -2435], [-1150, -196, -2404], [-800, -168, -2430]];
  const nodes = [[0, -610, 1570], [0, -610, 1020], [0, -604, 370], [-75, -574, 10], [-312, -505, -380], [-510, -482, -811], [-456, -504, -1190], [-521, -470, -1610], ...side, [-387, -140, -2450], [-145, -188, -2300], [-110, -288, -1910]];
  const first = nodes.length;
  for (let k = 0; k <= 32; k++) { const t = k / 32, a = 2 * pi * (t - Math.sin(2 * pi * t) / (2 * pi) * 0.61); nodes.push([-110 - 425 * Math.sin(a), 108 - 425 * Math.cos(a), -1540 + 2440 * t]); }
  nodes.push([-218, -331, 1240], [-126, -336, 1510], [261, -364, 1780], [472, -438, 2100], [413, -516, 2370], [185, -565, 2440], [13, -608, 2190]);
  const path = new THREE.CatmullRomCurve3(nodes.map((p) => new V(...p)), true, 'centripetal');
  const point = path.getPoint.bind(path), squeeze = 0.9363670527253998;
  path.getPoint = (t, out = new V()) => { point(t, out); out.z *= squeeze; return bend(out); };
  path.arcLengthDivisions = 8192;
  const L = path.getLength(), steps = 960, frames = [];
  for (let i = 0; i < steps; i++) {
    const u = i / steps, t = path.getUtoTmapping(u), p = path.getPoint(t), f = path.getTangent(t);
    const k = t * nodes.length - first, top = new V(0, 1, 0), local = flat(p);
    if (k >= 0 && k <= 32) top.set(-110 - local.x, 108 - local.y, 0).normalize();
    top.applyAxisAngle(XA, -local.z / R);
    let right = f.clone().cross(top).normalize(); const up = right.clone().cross(f);
    const delta = path.getTangentAt((u + 40 / L) % 1).sub(path.getTangentAt((u + 1 - 40 / L) % 1));
    let roll = Math.max(-0.55, Math.min(0.55, delta.dot(right) * 1.46));
    if (k >= 0 && k <= 32) roll *= Math.abs(1 - Math.min(1, k / 3, (32 - k) / 3));
    up.applyAxisAngle(f, roll); right = new V().crossVectors(f, up).normalize();
    frames.push({ p, f, up, right, local, loop: k >= 0 && k <= 32 });
  }
  // peralte suavizado sobre 160 m y reproyectado sobre el plano normal a la tangente
  const span = Math.round(80 * steps / L);
  const ups = frames.map((q, i) => { const v = new V(); for (let j = -span; j <= span; j++) v.addScaledVector(frames[(i + j + steps) % steps].up, span + 1 - Math.abs(j)); return v.addScaledVector(q.f, -v.dot(q.f)).normalize(); });
  frames.forEach((q, i) => { q.up.copy(ups[i]); q.right.crossVectors(q.f, q.up).normalize(); });
  // giro del mundo: la vertical de la parrilla pasa a ser +Y (solo sobre X, el eje del anillo sigue siendo X)
  const u0 = new V(0, frames[0].up.y, frames[0].up.z).normalize();
  const Q = new THREE.Quaternion().setFromUnitVectors(u0, new V(0, 1, 0));
  const tilt = new THREE.Euler().setFromQuaternion(Q).x;
  const loopFirst = frames.findIndex((q) => q.loop), loopLast = frames.length - 1 - [...frames].reverse().findIndex((q) => q.loop);
  return (_route = { frames, L, steps, Q, tilt, loop: [loopFirst / steps, loopLast / steps] });
}
export function helixSunDir() { return SUN_ST.clone().applyQuaternion(route().Q); }

// ── Atmósfera del prototipo: densidades gaussianas integradas a lo largo del rayo (haces de luz y vapor) ──
function atmosphereGLSL(lite) {
  const K = lite ? 1 : 3;          // bahías a cada lado del ojo con haz propio
  return /* glsl */`
 uniform vec3 eyeLocal;
 uniform float rays,steam,epoch,spinRad,lin,aura;
 uniform float openA[31],openB[31];
 vec3 OUT(vec3 c){ return pow(max(c,vec3(0.)),vec3(2.2))*lin; }     // el prototipo pintaba en pantalla: aquí pasa a lineal (tono y bloom del juego)
 vec3 localDir(vec3 d){ float ca=cos(spinRad),sa=sin(spinRad); return vec3(d.x,ca*d.y+sa*d.z,ca*d.z-sa*d.y); }
 float density(vec3 a,vec3 b,float depth,float unit){
  float inv=inversesqrt(max(1.e-10,dot(b,b))); vec3 ray=b*inv; float t=-dot(a,ray); vec3 p=a+ray*t; float radial=dot(p,p);
  float limit=smoothstep(-1.25,1.25,t)-smoothstep(-1.25,1.25,t-depth/inv);
  return exp(-radial)*max(0.,limit)*min(2.4,inv/unit);
 }
 float beam(vec3 a,vec3 d,float dist,vec3 center,vec3 width){ return density((a-center)/width,d/width,dist,width.z); }
 // haz que entra por una abertura del costado al sol (ángulo ang, semiancho hw) en la bahía z0: elipsoide largo a lo largo de la luz
 const vec3 BD=vec3(.8395,-.4897,-.2349);
 float shaft(vec3 o,vec3 d,float depth,float ang,float hw,float z0){
  vec3 P0=vec3(sin(ang)*1186.,-cos(ang)*1186.,z0), C=P0+BD*1500.;
  vec3 T=vec3(cos(ang),sin(ang),0.), U=normalize(T-BD*dot(BD,T)), W=normalize(cross(BD,U));
  vec3 sg=vec3(1500.,max(38.,1186.*hw*.5*length(T-BD*dot(BD,T))),95.);
  vec3 a=o-C;
  return density(vec3(dot(a,BD),dot(a,U),dot(a,W))/sg,vec3(dot(d,BD),dot(d,U),dot(d,W))/sg,depth,sg.y);
 }
 float plume(vec3 a,vec3 d,float depth,vec3 origin,vec3 size){
  vec3 t=a-origin; float drift=sin(epoch*.6+origin.z); t.x-=.27*t.y+drift*4.; d.x-=d.y*.27;
  float v=density(t/size,d/size,depth,size.z);
  t.y-=size.y*.80;t.x-=drift*14.;t.z-=size.z*.49;
  ${lite ? 'return v;' : 't.x+=12.*sin(t.y*.013+origin.x+epoch*.45); return v+.52*density(t/size,d/size,depth,size.z);'}
 }
 vec3 atmosphereAt(vec3 colour,vec3 dir,float depth,float energy){
  vec3 o=eyeLocal;
  if(abs(o.x)>2200.||depth<4.)return colour;
  float f=0.;
  if(rays>0.){
   vec3 a=vec3(o.x,o.y+.58333*o.x,o.z+.33333*o.x); vec3 d=vec3(dir.x,dir.y+.58333*dir.x,dir.z+.33333*dir.x);
   f=beam(a,d,depth,vec3(-178.,-488.,-42.),vec3(970.,100.,99.));
   f+=.56*beam(a,d,depth,vec3(-138.,-364.,-1134.),vec3(960.,197.,116.));
   f+=.59*beam(a,d,depth,vec3(-91.,-72.,756.),vec3(921.,156.,96.));
   f+=.66*beam(a,d,depth,vec3(-254.,-206.,-2243.),vec3(840.,158.,105.));
   f*=.5;
   // haces por cada abertura abierta del costado al sol, en las bahías cercanas (las cubiertas del prototipo deciden cuáles)
   float kc=floor(o.z/375.+.5);
   for(int j=-${K};j<=${K};j++){
    float k=clamp(kc+float(j),-15.,15.); int ki=int(k+15.);
    float z0=k*375.;
    if(openA[ki]>.5) f+=1.15*min(.55,shaft(o,dir,depth,-1.934,.31,z0));     // tope: una lámina vista de canto no se vuelve un tajo blanco
    if(openB[ki]>.5) f+=.8*min(.55,shaft(o,dir,depth,-2.246,.104,z0));
   }
   float shimmer=.86+.14*sin(epoch*.37+o.z*.002);
   f*=rays*energy*shimmer*(.62+.7*max(0.,dot(dir,vec3(-.84,.49,.28))));
  }
  float m=0.;
  if(steam>0.){
   m=plume(o,dir,depth,vec3(-573.,-611.,-219.),vec3(72.,147.,83.));
   m+=plume(o,dir,depth,vec3(151.,-578.,-651.),vec3(58.,120.,55.));
   m+=plume(o,dir,depth,vec3(-281.,-386.,-1620.),vec3(106.,166.,111.));
   m+=plume(o,dir,depth,vec3(-233.,-493.,1645.),vec3(91.,173.,87.));
   m*=steam*(.94+.06*sin(epoch*.83));
  }
  float range=1.-smoothstep(1220.,2160.,abs(o.x));
  // bruma baja: se posa entre las torres sobre el suelo de la ciudad (y local −832) y se va con la altura
  float y0=max(o.y+832.,0.), dy=dir.y, D=min(depth,7000.), H=95.;
  float mv=abs(dy)<1.e-4 ? exp(-y0/H)*D : H/dy*exp(-y0/H)*(1.-exp(-clamp(dy*D/H,-30.,30.)));
  mv=max(mv,0.)*(.8+.2*sin(o.z*.0021+epoch*.07));
  float gm=(1.-exp(-mv/650.))*.55*range;
  vec3 c=mix(colour,vec3(.47,.44,.47),gm);
  c=mix(c,vec3(.62,.656,.719),min(.68,m*.53*range));
  // el aire en sombra apaga lo lejano; los haces encienden el aire: contraste de catedral
  c*=1.-.34*(1.-exp(-depth*.00045))*range;
  c+=vec3(1.,.79,.56)*(1.-exp(-.8*f))*.82*range;
  // aura: el aire del cilindro brilla hacia el sol y se carga de luz con la distancia
  float fs=pow(max(0.,dot(dir,vec3(-.84,.49,.28))),5.);
  c+=vec3(1.,.8,.6)*(.008+.12*fs)*(1.-exp(-depth*.0004))*aura*range;
  return c;
 }
`;
}
// aberturas del costado al sol que quedan abiertas en cada bahía k = −15…15 (misma lógica que las cubiertas)
const OPEN_A = [], OPEN_B = [];
for (let k = -15; k <= 15; k++) { OPEN_A.push((((k + 12) % 4 === 2 && k !== -2) || k === -1 || k === -4) ? 0 : 1); OPEN_B.push(k % 3 !== 0 ? 1 : 0); }

// ── Ciudad y estructura del anillo (prototipo HELIX 06, sin cambios de diseño) ──
function buildCity(T, skin, glow, lite, rt) {
  const root = new T.Group(), batches = {}, M = new T.Matrix4(), C = new T.Color(), pi = Math.PI, V = T.Vector3;
  const { frames, L } = rt, steps = frames.length;
  const atmosphere = atmosphereGLSL(lite);
  root.userData.fx = { eyeLocal: { value: new V() }, rays: { value: 1 }, steam: { value: 1 }, epoch: { value: 0 }, spinRad: { value: 0 }, lin: { value: 1 }, aura: { value: 1 }, openA: { value: OPEN_A }, openB: { value: OPEN_B } };
  root.userData.setView = function (camera, seconds) {
    const u = this.fx;
    u.eyeLocal.value.copy(camera.position).sub(root.position).applyAxisAngle(XA, -root.rotation.x);
    u.spinRad.value = root.rotation.x; u.epoch.value = seconds;
  };
  const clearance = new Float32Array(5000).fill(1000);
  for (const { local: p } of frames) {
    for (let j = Math.max(0, Math.floor((5970 - p.z) / 60) - 2); j <= Math.min(199, Math.ceil((5970 - p.z) / 60) + 2); j++)
      for (let i = 0; i < 25; i++) if (Math.abs((i - 12) * 55 - p.x) < 82 && Math.abs(5970 - j * 60 - p.z) < 84) clearance[j * 25 + i] = Math.min(clearance[j * 25 + i], 832 + p.y - 63);
  }
  let seed = 2266; const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  function part(type, a, r, z, w, h, d, v = 1, disc = false) {
    const key = type + (disc === 'arc' ? 'R' : disc === 'orb' ? 'S' : disc ? 'D' : 'B');
    if (!batches[key]) batches[key] = [];
    M.makeRotationZ(a).scale(new T.Vector3(w, h, d)).setPosition(Math.sin(a) * r, -Math.cos(a) * r, z);
    batches[key].push([M.clone(), C.setRGB(v, v * 0.986, v * 0.982).clone()]);
  }
  const N = lite ? 40 : 64, step = 2 * pi / N;
  function arc(t, r, z, h, d, v, start = 0, end = N) { for (let i = start; i < end; i++) part(t, i * step, r, z, 2 * (r + h / 2) * Math.tan(step / 2) * 1.0001, h, d, v, 'arc'); }
  for (let k = 0; k < 32; k++) {
    const z = 5812.5 - k * 375;
    arc(2, 1200, z, 76, 76, 1.15); arc(3, 1160, z, 12, 43, 0.93);
    if (!lite && Math.abs(z) < 2600) { arc(2, 1151, z - 27, 12, 11, 1.3); arc(2, 1151, z + 27, 12, 11, 1.3); }
    for (let i = 0; i < 12; i++) {
      const a = i * pi / 6;
      part(3, a, 1164, z, 121, 55, 104, 0.85); part(2, a, 1132, z, 88, 17, 75, 1.2);
      if (i % 3 === 0 && i !== 9) part(3, a, 1230, z, 45, 38, 375);
    }
    for (let i = -2; i <= 2; i++) { part(3, pi + i * 0.075, 1105, z, 91, 117 - Math.abs(i) * 25, 375, 0.74); part(2, pi + i * 0.075, 1041 + Math.abs(i) * 12, z, 67, 12, 345, i === 0 ? 0.45 : 0.74); }
    for (const a of [2.88, -2.88]) part(2, a, 1110, z, 32, 32, 375, 0.95);
  }
  // cubiertas entre aros: campos superiores alternos, costado de estribor en sombra, lamas rotas
  for (let k = -15; k <= 15; k++) {
    const z = k * 375, half = 0.104;
    const shutter = (a, width, depth, offset, t, shade) => { const r = 1186; part(t, a, r, z + offset, 2 * r * Math.tan(width), 16, depth, shade); if (!lite && Math.abs(k) < 8) part(3, a + width - 0.006, 1169, z + offset, 17, 25, depth, 0.53); };
    for (let i = 0; i < 6; i++) shutter(2.17 + i * half * 2, half, 338, 0, i === 2 ? 2 : 3, 0.39 + 0.06 * (i % 3));
    if (k % 3 !== 1) shutter(1.962, half, 338, 0, 3, 0.54);
    for (let i = 0; i < 3; i++) shutter(-2.87 + i * half * 2, half, 338, 0, 3, 0.56);
    if (k % 3 === 0) shutter(-2.246, half, 338, 0, 2, 0.61);
    if (((k + 12) % 4 === 2 && k !== -2) || k === -1 || k === -4) { for (let i = 0; i < 3; i++) shutter(-2.038 + i * half * 2, half, 338, 0, 2, 0.82); }
    else if (!lite) { for (const s of [-1, 1]) shutter(-1.91, 0.146, 46, s * 141, 3, 0.62); }
    if (k % 4 === 0) shutter(-1.27, half, 338, 0, 3, 0.52);
  }
  // tablero urbano anclado a cada aro; las torres comparten la vertical local
  const nx = 25, nz = 200, heights = new Float32Array(nx * nz), beacons = []; root.userData.beacons = beacons;
  function block(t, x, y, z, w, h, d, v = 1, disc = false) { part(t, 0, -y, z, w, h, d, v, disc); batches[t + (disc === 'orb' ? 'S' : disc ? 'D' : 'B')].at(-1)[0].elements[12] = x; }
  for (let k = 0; k < 32; k++) {
    const z = 5812.5 - k * 375;
    for (let n = -4; n <= 4; n++) { const x = n * 158, deep = Math.sqrt(1150 ** 2 - x * x) - 832; block(3, x, -856, z, 158, 48, 375, 0.74); block(3, x, -856 - deep / 2, z, 55, deep, 65, 0.66); }
    for (const x of [-695, 695]) block(2, x, -822, z, 22, 22, 375, 0.94);
    for (let i = -1; i <= 1; i++) block(3, 335 + 100 * i, 946, z, 100, 121 + (k % 4 === 0 ? 36 : 0), 375, 0.39);
    for (let i = 0; i < 4; i++) block(3, 522 + 87 * i, 795 - 66 * i, z, 88, 189, 375, 0.43);
    block(2, 656, 585, z, 20, 20, 375, 0.48); block(3, 480, 822, z, 33, 164, 375, 0.44); block(3, 200, 1010, z, 120, 110, 375, 0.62); block(2, 475, 930, z, 12, 12, 375, 1.1);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let x = (i - 12) * 55 + (rand() - 0.5) * 7, z = 5970 - j * 60 + (rand() - 0.5) * 7;
    if (Math.abs(z) > 2650 || Math.abs(x) > 490) { x += Math.sin(z * 0.004 + i * 0.02) * 11; z += Math.sin(x * 0.013 + j * 0.04) * 16; }
    const w = 26 + rand() * 21, d = 30 + rand() * 22, t = rand() > 0.5 ? 0 : 1, v = 0.73 + rand() * 0.63;
    const group = 0.5 + 0.5 * Math.cos(j * 0.17 + i * 0.27 + Math.sin(j * 0.24) * 1.6);
    const core = Math.exp(-((Math.abs(x) - 285) ** 2) / 44000);
    let H = 15 + rand() * 37 + (42 + 245 * group) * core * rand() ** 2;
    if (i === 7 && j % 30 === 7 || i === 17 && j % 39 === 13 || i === 9 && j % 43 === 16) H = 366 + group * 54;
    const round = (i === 5 || i === 18) && j % 19 === (i === 5 ? 4 : 13);
    if (i === 12) continue;
    if (Math.abs(z) > 2800) { H *= 0.53 + 0.68 * Math.sin(j * 0.13 - i * 0.086) ** 2; if ((i * 3 + j * 13) % 31 === 3) H += 96 + 104 * group; if (Math.sin(j * 0.32 + i * 0.49) > 0.83 && H < 39) continue; }
    if (round && clearance[j * nx + i] > 340) {
      const h = 262 + 73 * group; heights[j * nx + i] = h;
      block(3, x, -832 + h / 2, z, 21, h, 21, 1, true);
      for (let n = 0; n < 6; n++) { const s = 43 + 8 * Math.sin(n * 0.95 + j), y = -832 + h - 20 - n * 34; block(1, x, y, z, s, 19, s, 1.28, true); block(2, x, y + 11, z, s + 2, 4, s + 2, 1.3, true); }
      continue;
    }
    if (lite && ((i % 2 && j % 2 && H < 78) || (Math.abs(z) > 3240 && i % 2 && H < 105))) continue;
    if (i === 11 || i === 13) H = Math.min(H, 106);
    if (Math.abs(x) > 520) H *= 0.61;
    const limit = clearance[j * nx + i];
    if (H + (H > 355 ? 150 : H > 166 ? 81 : H > 107 ? 39 : 8) > limit) H = Math.min(H, limit - 10, 104);
    heights[j * nx + i] = H;
    block(t, x, -832 + H / 2, z, w, H, d, v);
    if (H > 107) {
      const cap = Math.min(39, H * 0.18);
      block(1 - t, x, -832 + H + cap / 2, z, w * 0.68, cap, d * 0.74, v * 1.1);
      // coronas redondeadas en lugar de agujas (Dear, 16 dic.: contornos demasiado picudos)
      if (H > 166) beacons.push([x, -832 + H + cap + (H > 355 ? 74 : 16), z]);
      if (H > 355) { block(1, x, -832 + H + cap + 27, z, w * 0.51, 54, d * 0.43, 1.24); block(3, x, -832 + H + cap + 60, z, w * 0.42, 12, w * 0.42, 0.9, true); block(2, x, -832 + H + cap + 69, z, w * 0.3, 6, w * 0.3, 1.2, true); }
      else if (H > 166) { block(2, x, -832 + H + cap + 6, z, w * 0.46, 10, w * 0.46, 1.1, true); block(3, x, -832 + H + cap + 13, z, w * 0.3, 5, w * 0.3, 0.9, true); }
    } else if (!lite && H > 51) block(3, x, -828 + H, z, w * 0.69, 8, d * 0.65, 1);
  }
  // costillas de servicio y bahías numeradas del collar; el detalle fino se queda cerca de la pista
  for (let k = 0; k < 32; k++) {
    const z = 5812.5 - k * 375;
    if (Math.abs(z) > 3600) continue;
    for (let i = 0; i < 12; i++) {
      const a = i * pi / 6;
      if (i % 3 === 0 || i === 5 || i === 4) continue;
      part(3, a, 1124, z, 49, 26, 92, 0.61); part(2, a, 1107, z, 32, 12, 65, 1.31);
      if (!lite) for (const s of [-1, 1]) part(2, a + s * 0.038, 1125, z, 8, 32, 132, 0.95);
    }
    if (!lite) for (const a of [-1.34, -1.96, 1.38]) { if (z > 3250) continue; part(3, a, 1165, z + 187.5, 12, 12, 375, 0.87); part(2, a + 0.012, 1164, z + 187.5, 5, 8, 375, 1.19); }
    for (let j = 0; j < (lite ? 2 : 6); j++) { const x = 485 + 44 * j, y = 742 - 29 * j; block(3, x, y, z + 22 * Math.sin(k * 2 + j), 39, 96, 210 + (k % 4) * 19, 0.55); block(2, x, y - 50, z, 13, 6, 137, 0.64); }
  }
  // la ciudad baja: podios, cámaras de cubierta y hombros de torre
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const z = 5970 - j * 60, x = (i - 12) * 55, k = j * nx + i, h = heights[k];
    if (Math.abs(z) > 3150 || !h || i === 12) continue;
    const m = (k * 277 + 17) % 97;
    if (!lite && m % 3 === 0) { const podium = 9 + m % 13; block(1, x, -832 + podium / 2, z, 52, podium, 56, 0.82); }
    if (h > 125 && m % 3 !== 0) { const y = h * (0.51 + 0.004 * m); block(2, x - 17, -832 + y * 0.5, z + 6, 10, y, 19, 0.78); if (!lite) block(3, x + 15, -832 + h * 0.47, z - 12, 9, h * 0.94, 18, 1.18); }
    else if (!lite && h < 72 && m % 4 === 0) { const y = h + 9; block(3, x - 6, -832 + y, z + 3, 10, 19, 14, 1.1); }
  }
  // muelles y galerías de tránsito en el borde bajo de la ciudad
  for (const s of [-1, 1]) for (let j = -8; j <= 8; j++) {
    const z = j * 375;
    block(3, s * 694, -745, z, 21, 24, 375, 0.76); block(2, s * 694, -731, z, 22, 4, 375, 0.84); block(1, s * 694, -787, z, 20, 88, 60, 1.14);
    if (!lite) block(2, s * 672, -767, z, 12, 7, 375, 1.24);
  }
  // bulevar de servicio
  for (let k = 0; k < 32; k++) {
    const z = 5812.5 - k * 375;
    for (const side of [-1, 1]) {
      block(3, side * 13, -801, z, 5, 39, 375, 0.87); block(2, side * 13, -778, z, 8, 7, 375, 0.57);
      if (!lite || Math.abs(z) < 1700) { block(1, side * 14, -772, z + 15, 6, 6, 306, 1.3); block(3, side * 13, -786, z + 134, 12, 23, 71, 0.84); }
    }
    if (Math.abs(z) > 1900 || z < 0) for (let q = 0; q < 4; q += lite ? 2 : 1) { const h = 35 + (k * 29 + q * 61) % 68; block(1, 0, -799 + h / 2, z + q * 87 - 136, 20, h, 54, 0.96); block(2, 0, -796 + h, z + q * 87 - 136, 16, 6, 48, 0.85); }
  }
  // resto del anillo, fuera del distrito de carreras: se conservan todos los aros, con menos segmentos
  for (let k = 16; k < 80; k++) {
    const z = (k + 0.5) * 375, coarse = lite ? 16 : 24;
    for (let n = 0; n < coarse; n++) { const a = n * 2 * pi / coarse; part(2, a, 1200, z, 2480 * Math.tan(pi / coarse), 76, k % 8 === 0 ? 122 : 76, 0.96, 'arc'); }
    block(3, 0, -863, z, 1422, 68, 388, 0.94); block(3, 275, 960, z, 885, 148, 427, 0.68);
    for (const s of [-1, 1]) { block(2, s * 692, -820, z, 33, 18, 390, 0.92); part(3, s * pi / 2, 1200, z, 42, 42, 389, 0.71); if (k % 8 === 0) part(3, s * pi / 2, 1232, z, 325, 162, 200, 0.87); }
    const m = lite ? 3 : 6;
    for (let i = 0; i < m; i++) {
      const x = (i + 0.5 - m / 2) * 1260 / m;
      let h = 35 + rand() ** 2 * (100 + 240 * (0.5 + 0.5 * Math.sin(k * 1.25 + i)));
      if ((k + i) % 7 === 0) h += 122;
      block((i + k) % 2, x, -832 + h / 2, z, (870 + rand() * 248) / m, h, 185 + rand() * 118, 0.66 + rand() * 0.63);
      if (h > 220) block(2, x, -832 + h + 31, z, 315 / m, 62, 90, 0.9);
    }
  }
  // ── Torre colgante (Dear, 16 dic.): nace en la bóveda y baja por debajo de la cima del loop (y 532), a ~300 m del tablero ──
  {
    const X = 250, Z = -450, top = 880, bottom = 392;
    let near = 1e9; for (const { local: q } of frames) if (q.y > bottom - 120) near = Math.min(near, Math.hypot(q.x - X, q.z - Z));
    root.userData.spireClear = near;
    block(3, X, top + 20, Z, 230, 40, 230, 0.62, true);                       // collar de anclaje bajo los bloques de la bóveda
    block(2, X, top - 2, Z, 236, 5, 236, 1.25, true);
    for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2 + 0.4) * 96, sn = Math.sin(a * Math.PI / 2 + 0.4) * 96; block(3, X + c, top - 70, Z + sn, 10, 150, 10, 0.7); }
    block(3, X, (top + bottom) / 2, Z, 34, top - bottom, 34, 0.8, true);       // núcleo
    const tiers = 11;
    for (let n = 0; n < tiers; n++) {
      const t = n / (tiers - 1), y = top - 30 - n * 40, w = 168 * (1 - t) ** 1.25 + 46;
      block(n % 2, X, y, Z, w, 31, w, 0.9 + 0.12 * (n % 3), true);              // pisos con ventanas
      block(2, X, y - 17.5, Z, w + 5, 4, w + 5, n % 3 === 1 ? 1.35 : 0.95, true); // cornisas, una de cada tres encendida
      if (n % 3 === 2) block(3, X, y - 26, Z, w * 0.7, 10, w * 0.7, 0.6, true);
    }
    block(1, X, bottom + 18, Z, 40, 30, 40, 1.15, true);
    block(2, X, bottom, Z, 30, 6, 30, 1.4, true);                             // farol inferior
    block(3, X, bottom - 14, Z, 16, 22, 16, 0.95, 'orb');
  }
  for (const [x, y, z, r] of [[-497, -313, 655, 26], [-584, -231, 532, 13], [-587, -282, 495, 8], [632, -187, -473, 34], [695, -125, -340, 16]]) { block(3, x, y, z, r * 2, r * 2, r * 2, 1.08, 'orb'); block(2, x, y, z, 2 * r + 2, 1.6, 2 * r + 2, 0.98, true); }
  const grid = (m) => { const e = m.elements, i = Math.round(e[12] / 55) + 12, j = Math.round((5970 - e[14]) / 60); return i >= 0 && i < nx && j >= 0 && j < nz && e[13] < -400 && e[13] > -840 ? j * nx + i : -1; };
  const cover = (k, h) => { let sum = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!(i || j) || k % nx + i < 0 || k % nx + i >= nx) continue; const rise = Math.max(0, (heights[k + nx * j + i] || 0) - h); sum += rise / Math.sqrt(rise * rise + (i && j ? 4600 : 1820)); } return sum / 8; };
  const SALAS = /* glsl */`
  varying vec3 bP,bE,bN,bS;
  // Salas tras el vidrio (interior mapping): el rayo entra en una caja por ventana y pinta lo que toca; no añade geometría.
  // Sirve para cajas y para torres cilíndricas (la fachada se desenrolla por el ángulo). rgb = luz; a = cuánto sustituye a lo pintado.
  vec3 salaTono(float h){ return h<.46?vec3(1.,.74,.46):h<.78?vec3(1.,.88,.7):h<.93?vec3(.84,.92,1.):vec3(.36,.62,1.); }   // ámbar, champán, blanco frío, azul
  vec4 salas(float seed,float sty,float district,vec3 env,out float wall,out vec3 glass,out float near,out vec3 spill){
   near=0.; wall=1.; glass=vec3(0.); spill=vec3(0.); seed=floor(seed*4096.+.5)/4096.;
   vec3 rd=normalize(bP-bE), N=normalize(bN); bool fx=abs(N.x)>.9, rnd=DISCO>0;
   if(abs(N.y)>.5) return vec4(0.);
   vec3 S=rnd?vec3(N.z,0.,-N.x):fx?vec3(0.,0.,1.):vec3(1.,0.,0.);
   float rad=bS.x*.5, W=rnd?6.2831853*rad:fx?bS.z:bS.x, H=bS.y;
   float a=rnd?(atan(N.x,N.z)+3.14159265)*rad:(fx?bP.z:bP.x)+W*.5, b=bP.y+H*.5;
   bool cw0=sty<.2&&!rnd; float nW=rnd?3.*max(1.,floor(W/4.2)):max(1.,floor(W/(cw0?3.4:4.6))), nH=max(1.,floor(H/(rnd?2.25:4.1))), cw=W/nW, ch=H/nH;
   vec2 g=vec2(a/cw,b/ch), fw=vec2(rnd?length(vec2(dot(dFdx(bP),S),dot(dFdy(bP),S)))/cw:fwidth(g.x),fwidth(g.y));
   vec2 id=min(floor(g),vec2(nW-1.,nH-1.)), f=g-id;
   near=1.-smoothstep(.16,.42,max(fw.x,fw.y)); if(near<=0.) return vec4(0.);
   float into=max(.04,-dot(rd,N)), ra=dot(rd,S), rb=rd.y;
   float face=floor(seed*911.)+(rnd?5.:fx?(N.x>0.?3.:11.):(N.z>0.?17.:23.));
   vec2 lo=cw0?vec2(.05,.12):rnd?vec2(.06,.24):vec2(.13,.2), hi=cw0?vec2(.95,.92):rnd?vec2(.94,.8):vec2(.87,.86);
   vec2 q=f*vec2(cw,ch), L0=lo*vec2(cw,ch), H0=hi*vec2(cw,ch), ew=fw*vec2(cw,ch)*.75;
   vec2 in0=smoothstep(L0-ew,L0+ew,q)*(1.-smoothstep(H0-ew,H0+ew,q)); float open=in0.x*in0.y;
   vec2 gq=q+vec2(ra,rb)*((rnd?.18:.45)/into); vec2 in1=smoothstep(L0-ew,L0+ew,gq)*(1.-smoothstep(H0-ew,H0+ew,gq)); float pane=in1.x*in1.y;   // vidrio retranqueado: lo demás es jamba
   float mul=cw0||rnd?0.:1.-smoothstep(.02,.02+ew.x+.02,abs(gq.x-cw*.5)-.02);
   float grp=cw0||rnd?3.:1., ri=floor(id.x/grp), rw=cw*grp, px=gq.x+(id.x-ri*grp)*cw;
   vec2 rid=vec2(ri,id.y)+face; float h0=h1(rid), h2=h1(rid*1.7+4.), h3=h1(rid*2.9+9.), h4=h1(rid*.73+21.);
   float D=3.6+3.*h4;
   float ta=(ra>0.?(rw-px):px)/max(.001,abs(ra)), tb=(rb>0.?(ch*.97-gq.y):gq.y-ch*.03)/max(.001,abs(rb)), tc=D/into;
   float t=max(0.,min(tc,min(ta,tb))); vec3 hp=vec3(px+ra*t,gq.y+rb*t,into*t);
   float isB=step(tc,min(ta,tb)), isV=(1.-isB)*step(tb,ta), isS=1.-isB-isV;
   vec3 wallC=h2<.4?vec3(.52,.48,.42):h2<.6?vec3(.44,.39,.33):h2<.82?vec3(.34,.36,.4):vec3(.62,.6,.55);
   float floorF=isV*step(rb,0.), ceilF=isV*step(0.,rb);
   vec3 c=wallC*(isB*.95+isS*.7)+floorF*vec3(.2,.165,.13)+ceilF*vec3(.5,.48,.45);
   c+=ceilF*vec3(2.1,2.,1.85)*step(abs(fract(hp.z*.45+h3)-.5),.1);                       // líneas de luz del techo
   float cell=h1(vec2(floor(hp.x*1.3),floor(h0*97.)));
   c*=1.-isB*.72*step(hp.y,ch*(.16+.34*cell))*step(.3,cell);                              // mobiliario y siluetas
   c*=1.-floorF*.6*step(.55,h1(floor(hp.xz*1.1)+rid));
   c*=1.-isB*.25*step(.8,fract(hp.y*1.9))*step(.5,h3);
   c*=.35+.65*exp(-hp.z*.2);
   float drop=h3>.52?(h3-.52)*1.5:0., v=(gq.y-L0.y)/(H0.y-L0.y);
   vec3 blind=mix(vec3(.5,.46,.4),vec3(.34,.36,.4),step(.6,h2))*(.75+.25*step(.5,fract(gq.y*5.)));
   c=mix(c,blind*.55,step(1.-drop,v));
   // Ritmo: ocupación propia por edificio, vacíos grandes (manchas de varias plantas), plantas técnicas a oscuras y alguna planta entera viva
   float ocu=h1(vec2(seed*57.,3.)); ocu=ocu<.3?.07:ocu<.75?.2:.36; ocu*=.65+.7*district; if(cw0) ocu=.3+.25*district; if(sty>=.36&&sty<.5) ocu=.04;
   if(rnd) ocu=.12+.18*ocu; if(localHeight>300.) ocu*=.6;                                                         // torre colgante: más contenida
   float u=id.x/grp;
   float mancha=smoothstep(.42,.6,vn(rnd?vec2(u*.3+seed*31.,id.y*.8+face):vec2(u*.2+seed*31.,id.y*.17+face)));   // cilindros: cintas horizontales
   float tecnica=step(.5,mod(id.y+floor(seed*9.),9.));                                    // una de cada nueve plantas, apagada
   float viva=step(.955,h1(vec2(id.y*1.3,face+7.)));
   float p=(ocu*(.12+1.75*mancha)+viva*.5)*tecnica;
   float on=step(1.-p,h0);
   float casa=h1(vec2(seed*23.,9.)), tk=mix(h4,casa*.8,.45); if(h2>.955) tk=.97; if(casa>.93) tk=.8+.2*h4;   // cada torre con su temperatura; azules sueltos
   vec3 tone=salaTono(tk);
   float fl=step(.985,h4)*step(.4,fract(sin(floor(epoch*9.))*43.7));
   float nivel=.55+.75*h2;
   vec3 room=c*tone*on*(1.-fl)*2.1*nivel;
   float fr=.05+.95*pow(1.-into,5.);
   glass=c*(1.-on)*.05+env*fr+vec3(.014,.017,.024);
   room=mix(room,vec3(.05,.047,.045),mul*.85);
   wall=mix(1.,mix(.5,1.,pane),open);
   vec2 dd=max(max(L0-q,q-H0),0.); spill=tone*on*(1.-fl)*nivel*exp(-dot(dd,dd)*5.)*(1.-open)*.09*near;   // la luz mancha el marco
   // cilindros: la piel original de lamas finas se conserva; solo la sala encendida abre hueco
   if(rnd){ spill*=.6; wall=mix(1.,wall,on); return vec4(room*vec3(1.,.9,.76)*pane*.6,near*open*mix(.22,1.,on)); }
   return vec4(room*pane+env*fr*on*.6*pane,near*open);
  }
`;
  const cityVS = /* glsl */`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 cityPos;varying vec3 solar;varying float localHeight;varying vec2 st;varying vec3 P,N,col;varying float seed;varying vec3 base;
  ${CIUDAD2 ? 'uniform vec3 eyeLocal;varying vec3 bP,bE,bN,bS;' : ''}
  attribute vec4 tile;attribute vec2 occlusion;varying float occ;
  void main(){seed=fract(sin(float(gl_InstanceID)*12.9898+tile.x*78.233)*43758.5453);base=(instanceMatrix*vec4(0.,-.5,0.,1.)).xyz;solar=mat3(modelMatrix)*normalize(vec3(-.84,.49,.28));cityPos=(instanceMatrix*vec4(position,1.)).xyz;localHeight=5729.578-length(vec2(5729.578-cityPos.y,cityPos.z));occ=mix(occlusion.x,occlusion.y,position.y+.5);st=.5*(floor(uv*2.)+fract(uv*2.)*tile.xy+tile.zw);P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);col=instanceColor;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  ${CIUDAD2 ? `vec3 k0=instanceMatrix[0].xyz,k1=instanceMatrix[1].xyz,k2=instanceMatrix[2].xyz; bS=vec3(length(k0),length(k1),length(k2)); vec3 eo=eyeLocal-instanceMatrix[3].xyz; bP=position*bS; bE=vec3(dot(eo,k0)/bS.x,dot(eo,k1)/bS.y,dot(eo,k2)/bS.z); bN=normal;` : ''}
  #include <logdepthbuf_vertex>
  }`;
  const cityFS = /* glsl */`${atmosphere}
 uniform sampler2D sunDepth;uniform float omitRoad;
 float castLight(vec3 q){
  vec2 p=vec2(q.z+q.x/3.,q.y+q.x*7./12.)/vec2(6400.,3200.)+.5;
  float t=(1.-smoothstep(.458,.499,abs(p.x-.5)))*(1.-smoothstep(.458,.499,abs(p.y-.5)));
  vec4 both=texture2D(sunDepth,p);vec2 d=mix(both.rg,both.ba,omitRoad);
  float delta=dot(d,vec2(4080.,15.9375))-1600.+q.x;
  return 1.-t*smoothstep(8.,23.,delta);
 }
  uniform sampler2D skin,glow;uniform float power,air,aoPower;
  #include <logdepthbuf_pars_fragment>
  varying vec3 cityPos;varying vec3 solar;varying float localHeight;varying vec2 st;varying vec3 P,N,col;varying float occ;varying float seed;varying vec3 base;
  float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  ${CIUDAD2 ? SALAS : ''}
  void main(){
   #include <logdepthbuf_fragment>
   vec3 L=normalize(solar),V=normalize(cameraPosition-P),n=normalize(N);
   float depth=length(P-cameraPosition),r=length(vec2(cityPos.x,localHeight));
   float shade=mix(.07,1.,castLight(cityPos));
   float canopy=smoothstep(255.,312.,localHeight+cityPos.x*.58)*smoothstep(-230.,50.,cityPos.x);
   float gate=1.-smoothstep(70.,165.,abs(mod(cityPos.z+.38*cityPos.x+105.,750.)-375.));
   float sun=max(dot(n,L),0.)*shade*(1.-.91*canopy)*(1.-.76*gate);
   float ao=clamp(1.-aoPower*(occ*.81+.18*smoothstep(990.,1130.,r)+.26*max(0.,dot(vec2(n.x,n.y),vec2(cityPos.x,localHeight)/max(1.,r)))),.11,1.);
   vec3 texel=texture2D(skin,st).rgb;
   vec3 al=max(vec3(.02),(texel-.35)*1.24+.35)*col;
   // volumen y desgaste (segunda pasada, 16 dic.): tono propio por pieza, chorreones verticales, base más oscura
   float hb=localHeight-(5729.578-length(vec2(5729.578-base.y,base.z)));          // altura sobre la base de la pieza
   bool inner=localHeight<-300.&&length(vec2(cityPos.x,localHeight))<1100.;
   al*=.78+.42*seed;
   // variedad de piel dentro de la paleta (tercera pasada): marfil, gris cálido, burdeos, grafito y champán; aletas o antepechos
   float sty=fract(seed*7.31), skinK=fract(seed*5.13);
   if(inner){
    vec3 tint=skinK<.3?vec3(1.):skinK<.5?vec3(.86,.82,.8):skinK<.64?vec3(.8,.56,.6):skinK<.8?vec3(.52,.5,.58):vec3(1.06,.95,.8);
    al*=mix(vec3(1.),tint,.75);
    float fv=cityPos.x*abs(n.z)+cityPos.z*abs(n.x);
    if(fract(seed*3.3)<.3) al*=.8+.2*smoothstep(.2,.3,abs(fract(fv/2.7)-.5));            // aletas verticales
    else if(fract(seed*3.3)<.55) al*=.78+.22*smoothstep(.1,.2,abs(fract(localHeight/4.1)-.5)); // antepechos por planta
   }
   float face=cityPos.x*abs(n.z)+cityPos.z*abs(n.x);
   float streak=vn(vec2(face*.35,localHeight*.012))*.6+vn(vec2(face*1.7,localHeight*.05))*.4;
   al*=1.-.28*smoothstep(.45,.95,streak)*(1.-abs(n.y));
   if(inner) al*=mix(.42,1.,smoothstep(0.,90.,hb))*(.9+.2*smoothstep(-830.,-500.,localHeight));
   float civic=step(.5,st.y);
   float trim=smoothstep(.02,.05,abs(fract(localHeight*.026)-.5));
   al*=1.-.33*civic*(1.-trim);
   vec3 c=al*(vec3(.29,.335,.425)*ao*(1.-.5*canopy)+sun*power*vec3(1.87,1.47,1.25)*sqrt(ao));
   vec3 lit=texture2D(glow,st).rgb;
   vec3 halo=texture2D(glow,st,2.4).rgb;
   {   // ventanas: estilos por edificio y parpadeos (tercera pasada, 16 dic.)
    vec2 cell=vec2(floor(face/5.3),floor(localHeight/4.1));
    float district=vn(vec2(cityPos.x,cityPos.z)*.0021+3.1)*.7+vn(vec2(cityPos.x,cityPos.z)*.009)*.3;
    float on=step(mix(.9,.55,smoothstep(.25,.8,district)),h1(cell+seed*91.));
    on*=step(.38,h1(vec2(cell.y,seed*37.)));                              // plantas enteras a oscuras
    vec3 tone=mix(vec3(1.,.72,.42),vec3(1.,.9,.76),h1(cell*1.7));
    tone=mix(tone,vec3(.78,.8,1.),step(.9,h1(cell*2.3)));
    float fl=h1(cell*3.1+seed*13.);
    float flick=fl>.972?step(.3,fract(sin(floor(epoch*(5.+fl*27.))*(fl*91.7))*43758.5)):1.;      // tubos que fallan
    float slow=(fl>.93&&fl<=.972)?.5+.5*sin(epoch*(.7+fl*2.6)+fl*40.):1.;                       // pantallas, televisores
    float far=smoothstep(500.,2600.,depth);
    vec3 win=lit*tone*on*1.15*flick*slow; float farK=.32;
    if(inner&&hb>6.&&abs(n.y)<.5){
     if(sty<.2){            // muro cortina encendido entero: luz continua con montantes, sin celdas
      float mull=smoothstep(.04,.14,abs(fract(face/3.2)-.5))*smoothstep(.03,.1,abs(fract(localHeight/4.1)-.5));
      float fk=h1(vec2(floor(localHeight/4.1),seed*17.));
      win=vec3(1.,.8,.55)*(.08+.16*vn(vec2(face*.04,localHeight*.025+seed*9.)))*mull*(.35+.65*fk)*step(.18,fk); farK=.3;
     } else if(sty<.36){    // cristal oscuro con bandas de luz cada cinco plantas, latido lento
      float band=1.-smoothstep(.2,1.,abs(mod(localHeight+seed*40.,20.5)-1.));
      vec3 bc=fract(seed*3.7)<.6?vec3(1.,.64,.34):vec3(.66,.8,1.);
      c*=.55; win=bc*band*(.75+.25*sin(epoch*.5+seed*30.))*1.3; farK=.22;
     } else if(sty<.5){     // casi a oscuras: unas pocas ventanas
      win*=.14; farK=.06;
     }
    }
    lit=mix(win,lit*tone*farK,far);
    halo*=mix(.55,.9,district)*(sty<.5&&sty>=.36&&inner?.2:1.);
${CIUDAD2 ? `    bool colgante=localHeight>300.&&abs(cityPos.x-250.)<135.&&abs(cityPos.z+400.)<150.;
    float sombra=1.-clamp(sun*1.25,0.,1.);                                   // las luces mandan en la sombra y ceden al sol
    float acento=mix(.5,1.55,sombra)*(colgante?.7:1.);
    if((inner||colgante)&&civic>.5&&(DISCO>0||hb>3.)&&abs(n.y)<.5){
     vec3 rf=localDir(reflect(-V,n)); float al1=pow(max(0.,dot(rf,vec3(-.84,.49,.28))),4.);
     vec3 env=mix(vec3(.05,.05,.065),vec3(.62,.52,.43),smoothstep(-.25,.45,rf.y))*(.3+.7*shade)+vec3(1.,.76,.5)*al1*(.25+.75*shade);   // aire dorado del anillo reflejado
     float wl,nr; vec3 gls,sp; vec4 S=salas(seed,sty,district,env,wl,gls,nr,sp);
     float bandK=(sty>=.2&&sty<.36)?1.-smoothstep(.2,1.,abs(mod(localHeight+seed*40.,20.5)-1.)):0.; S.a*=1.-bandK; wl=mix(wl,1.,bandK);
     vec3 avg=max(vec3(.02),(textureLod(skin,st,6.).rgb-.35)*1.24+.35), own=max(vec3(.02),(texel-.35)*1.24+.35);
     if(DISCO<1) c*=mix(vec3(1.),avg/own*1.2,nr);
     if(DISCO>0){ vec3 hv=normalize(V+L); float an=pow(max(0.,dot(hv,n)),9.); c+=al*vec3(1.1,.86,.64)*an*shade*power*.4*nr; }           // brillo vertical satinado en los cilindros
     gls+=al*sun*power*vec3(1.87,1.47,1.25)*.34;                              // al sol, el vidrio devuelve el tono claro de su torre
     c=mix(c,gls,S.a*smoothstep(.5,1.,wl)); c*=mix(1.,.45,S.a*(1.-smoothstep(.5,1.,wl))); c+=sp*acento;
     lit*=1.-nr*(1.-bandK)*(DISCO>0?.2:1.); lit=mix(lit,S.rgb*acento,S.a); halo*=1.-nr;
     lit=mix(lit,lit*mix(.75,1.3,sombra),1.-nr);
    }` : ''}
   }
   c+=(lit*vec3(1.12,1.02,.96)+halo*vec3(.35,.25,.19))*(1.-.4*sun);
   float spec=pow(max(0.,dot(normalize(V+L),n)),23.);
   c+=vec3(.78,.48,.29)*spec*shade*power*ao;
   float rim=pow(1.-clamp(dot(n,V),0.,1.),4.);
   c+=vec3(.21,.17,.13)*rim*(.12+sun)*power;
   float band=abs(mod(P.z+.33*P.x,375.)-187.5);
   float shaft=1.-smoothstep(6.,96.,abs(band-101.));
   float forwardLight=pow(max(0.,dot(-V,L)),4.);
   float inside=1.-smoothstep(1530.,5100.,abs(cameraPosition.x));
   float haze=(.07+.8*inside)*(1.-exp(-depth*.00033*air));
   float vapor=air*inside;
   float sunset=smoothstep(2300.,4700.,depth)*inside;
   vec3 mist=mix(vec3(.34,.322,.36),vec3(.95,.765,.635),.12+.6*forwardLight+.12*shade);
   mist=mix(mist,vec3(.30,.298,.365)+vec3(.17,.115,.082)*forwardLight,sunset*.90);
   float sunCurtain=smoothstep(30.,166.,localHeight+cityPos.x*.61);
   float scatter=pow(max(0.,dot(-V,normalize(vec3(-.69,.28,-.71)))),6.);
   float sideAir=vapor*power*scatter*(1.-exp(-depth*.00085));
   vec3 bounce=vec3(.115,.062,.047)*smoothstep(-835.,-440.,localHeight)*(1.-max(0.,n.y));
   c+=bounce*(1.-canopy)*ao*power;
   c=mix(c,mist,haze*(1.-.63*canopy));
   c+=vec3(.094,.083,.086)*vapor*(1.-sunCurtain)*smoothstep(420.,2600.,depth);
   c+=vec3(.165,.135,.115)*power*vapor*shade*(.25+forwardLight)*smoothstep(120.,1560.,depth)*(1.-haze);
   c+=vec3(.075,.067,.059)*shaft*vapor*power*smoothstep(220.,1300.,depth)*(1.-haze);
   float beam=1.-smoothstep(25.,263.,abs(localHeight+.63*cityPos.x+28.));
   c+=vec3(.23,.175,.145)*beam*vapor*smoothstep(520.,2310.,depth)*(.64+.36*shade);
   float matte=1.-smoothstep(-829.,-801.,localHeight);
   c=mix(c,al*vec3(.165,.16,.179)*(.66+.24*sun)+lit*vec3(.39,.22,.11)+mist*haze*.54,matte);
   c+=vec3(.19,.148,.118)*sideAir*(.56+.44*shade);
   float glint=pow(max(0.,dot(-V,normalize(vec3(-.84,.22,-.69)))),32.);
   c+=vec3(.55,.315,.135)*glint*shade*power*smoothstep(1030.,1160.,r);
   c+=vec3(.041,.032,.029)*vapor*smoothstep(160.,760.,depth)*smoothstep(.20,.24,-V.y)*(1.-smoothstep(.24,.38,-V.y))*(1.-canopy);
   float span=inside*smoothstep(1330.,4100.,depth)*min(1.,air);
   float slit=1.-smoothstep(66.,640.,abs(localHeight+.63*cityPos.x+324.));
   vec3 dusk=vec3(.264,.265,.322)+vec3(.245,.183,.131)*slit*power;
   c=mix(c,dusk,span*.88);
   float outer=1.-inside;
   float shell=smoothstep(1175.,1210.,r);
   float rail=abs(localHeight+846.);
   float windows=step(.51,fract(cityPos.z*.031+cityPos.y*.013));
   float trimLight=(1.-smoothstep(6.,13.,rail))*windows*step(675.,abs(cityPos.x));
   float seam=smoothstep(1180.,1220.,r)*(1.-smoothstep(14.,42.,abs(localHeight)));
   c=mix(c,c*vec3(.40,.48,.59)+vec3(.63,.42,.25)*sun*col+lit*1.8+vec3(1.,.52,.19)*(trimLight+.57*seam),outer);
   {   // ritmo de luz y sombra (cuarta pasada): las bahías sin abertura al sol quedan en penumbra, más cuanto más lejos
    float fz=cityPos.z/375., k0=floor(fz+.5), tz=fz-k0, kn=k0+(tz>0.?1.:-1.);
    int i0=int(clamp(k0,-15.,15.)+15.), i1=int(clamp(kn,-15.,15.)+15.);
    float b0=.38+.47*openA[i0]+.15*openB[i0], b1=.38+.47*openA[i1]+.15*openB[i1];
    float bay=mix(b0,b1,smoothstep(.3,.5,abs(tz))*.5);
    c*=mix(1.,bay,smoothstep(250.,1300.,depth)*inside*(1.-outer)*step(abs(fz),15.5));
   }
   c=c/(1.+.65*max(vec3(0.),c-.75));
   gl_FragColor=vec4(OUT(atmosphereAt(c,normalize(cityPos-eyeLocal),depth,power)),1.);
  }`;
  for (const [key, items] of Object.entries(batches)) {
    const g = key[1] === 'S' ? new T.SphereGeometry(0.5, lite ? 12 : 20, lite ? 8 : 12) : key[1] === 'D' ? new T.CylinderGeometry(0.5, 0.5, 1, lite ? 10 : CIUDAD2 ? 40 : 16) : new T.BoxGeometry();
    if (key[1] === 'R') g.setIndex(Array.from(g.index.array.slice(12)));
    const uv = g.attributes.uv, t = +key[0];
    for (let i = 0; i < uv.count; i++) { const q = t < 2 && Math.abs(g.attributes.normal.getY(i)) > 0.8 ? 3 : t; uv.setXY(i, ((q % 2) + 0.004 + 0.992 * uv.getX(i)) / 2, (1 - (q >> 1) + 0.004 + 0.992 * uv.getY(i)) / 2); }
    const mask = new Float32Array(items.length * 2);
    items.forEach(([m], i) => { const e = m.elements, k = grid(m), h = 832 + e[13], half = 0.5 * Math.hypot(e[4], e[5]); if (k >= 0 && h > 0) { mask[i * 2] = cover(k, h - half); mask[i * 2 + 1] = cover(k, h + half); } });
    g.setAttribute('occlusion', new T.InstancedBufferAttribute(mask, 2));
    const variation = new Float32Array(items.length * 4);
    items.forEach(([m], i) => { const e = m.elements, width = Math.hypot(e[0], e[1]), height = Math.hypot(e[4], e[5]); const a = rand(), b = rand(), w = t < 2 ? Math.min(0.96, 0.28 + width * 0.007 + a * 0.12) : 0.46 + 0.5 * a, h = t < 2 ? Math.min(0.98, 0.12 + height * 0.0065) : 0.45 + 0.53 * b; variation.set([w, h, (1 - w) * rand(), (1 - h) * rand()], i * 4); });
    g.setAttribute('tile', new T.InstancedBufferAttribute(variation, 4));
    // cada módulo, tangente al anillo; el ensanche radial evita huecos en el tablero urbano
    const transform = new T.Matrix4(), center = new V();
    for (const [m] of items) {
      const e = m.elements, angle = e[14] / R;
      center.setFromMatrixPosition(m);
      const extent = Math.abs(e[1]) + Math.abs(e[5]);
      const scale = (1 - e[13] / R) + (e[10] >= 300 ? extent / (2 * R) + 0.001 : 0);
      if (key[1] !== 'S') e[10] *= scale;
      m.premultiply(transform.makeRotationX(-angle)).setPosition(bend(center));
    }
    const mat = new T.ShaderMaterial({ uniforms: { air: { value: 1 }, power: { value: 1 }, aoPower: { value: 1 }, skin: { value: skin }, glow: { value: glow } }, vertexShader: cityVS, fragmentShader: cityFS, ...(CIUDAD2 ? { defines: { DISCO: key[1] === 'D' ? 1 : 0 } } : {}) });
    const mesh = new T.InstancedMesh(g, mat, items.length); mesh.name = 'HELIX ' + key;
    items.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c); });
    mesh.frustumCulled = false; root.add(mesh);
  }

  // ── Bajos del viaducto (prototipo): fascia exterior, faroles ámbar, pórticos, pilas y galerías bajo la recta ──
  // El tablero y los muros interiores los pone el juego; aquí solo lo que queda por fuera y por debajo. Para la
  // sombra del sol sobre la ciudad se usa el viaducto completo del prototipo (all).
  const xyz = [], colors = [], uvs = [], all = [];
  const pos = (i, x, y, z = 0) => { const a = frames[(i + steps) % steps]; return a.p.clone().addScaledVector(a.up, y).addScaledVector(a.right, x).addScaledVector(a.f, z); };
  let keep = true;
  const quad = (a, b, c, d, col) => { for (const idx of [0, 1, 2, 0, 2, 3]) { const p = [a, b, c, d][idx]; all.push(p.x, p.y, p.z); if (keep) { xyz.push(p.x, p.y, p.z); colors.push(...col); uvs.push(0, 0); } } };
  const strip = (i, x, y, w, h, col) => {
    const u = i * L / steps;
    quad(pos(i, x, y), pos(i, w, h), pos(i + 1, w, h), pos(i + 1, x, y), col);
    if (keep) for (let k = 0; k < 6; k++) { const j = uvs.length - 12 + k * 2; uvs[j] = [0, 3, 5].includes(k) ? x : w; uvs[j + 1] = [0, 1, 3].includes(k) ? u : u + L / steps; }
  };
  const side = [0.22, 0.136, 0.11], trim = [0.59, 0.48, 0.38], dark = [0.088, 0.078, 0.09], amber = [1, 0.59, 0.18];
  const box = (i, x, y, z, w, h, d, c) => { const q = []; for (let j = 0; j < 8; j++) q.push(pos(i, x + (j & 1 ? w : -w) * 0.5, y + (j & 2 ? h : -h) * 0.5, z + (j & 4 ? d : -d) * 0.5)); for (const [a, b, e, f] of [[0, 1, 3, 2], [5, 4, 6, 7], [0, 2, 6, 4], [1, 5, 7, 3], [2, 3, 7, 6], [4, 5, 1, 0]]) quad(q[a], q[b], q[e], q[f], c); };
  const lampEvery = lite ? 6 : 5;
  for (let i = 0; i < steps; i++) {
    keep = false;            // firme, muros y costados: los pone el juego (DECK_SOLID); solo cuentan para la sombra
    strip(i, -16, 0, 16, 0, [0.104, 0.112, 0.14]); strip(i, -15, -9, 15, -9, dark);
    for (const s of [-1, 1]) { strip(i, 16 * s, 0, 16 * s, 2.1, trim); strip(i, 16 * s, 2.1, 17.2 * s, 2.1, [0.88, 0.75, 0.56]); strip(i, 18 * s, 2.1, 21 * s, -3, side); strip(i, 21 * s, -3, 15 * s, -9, dark); }
    keep = true;
    for (const s of [-1, 1]) {
      if (i % lampEvery === 0) {
        box(i, s * 16.9, 3, 0, 0.49, 2.2, 0.55, dark); box(i, s * 16.9, 4.24, 0, 0.79, 0.48, 1.3, amber);
        if (!lite) { box(i, s * 21.2, -2, 0, 1, 5, 3.8, side); box(i, s * 21.1, -1.7, 0, 1.4, 0.56, 6.5, amber); box(i, s * 16.9, 3.87, 0, 1.05, 0.26, 2.4, dark); }
      }
    }
    if (i % (steps / 8) === 0) {
      for (const s of [-1, 1]) { box(i, s * 21, 6, 0, 3, 20, 5, side); box(i, s * 19.44, 7, 0, 0.22, 9, 1.8, [0.98, 0.8, 0.6]); }
      box(i, 0, 16, 0, 45, 2, 5, side); box(i, 0, 15, 0, 31, 0.22, 1, [0.98, 0.83, 0.66]);
    }
    // pilas hasta el suelo de la ciudad donde el viaducto va bajo y casi a nivel (antes solo bajo la recta de salida)
    if (i % 16 === 0 && !frames[i].loop && frames[i].local.y < -545) {        // solo pilas cortas (≤ 280 m): más altas parecían zancos
      const q = frames[i], rad = new V(0, R - q.p.y, -q.p.z).normalize(), hgt = 832 + q.local.y - 9;
      if (q.up.dot(rad) > 0.95) { box(i, 0, -9 - hgt / 2, 0, 14, hgt, 22, side); box(i, 0, -9 - hgt + 6, 0, 16, 12, 22, dark); box(i, 0, -12, 0, 24, 6, 20, side); }
    }
  }
  for (let i = 0; i < Math.round(steps * 1090 / L); i++) {
    strip(i, -21, -20, 21, -20, [0.115, 0.086, 0.093]);
    for (const sign of [-1, 1]) {
      strip(i, sign * 15, -8.8, sign * 21, -10.5, [0.42, 0.235, 0.19]); strip(i, sign * 21, -10.5, sign * 21, -20, [0.19, 0.124, 0.11]); strip(i, sign * 21.05, -11, sign * 21.05, -11.6, [1, 0.51, 0.19]);
      if (i % 4 === 0) { box(i, sign * 21, -14, 0, 2, 13, 5, [0.25, 0.134, 0.12]); box(i, sign * 20.8, -7.8, 0, 3, 1.6, 6, [0.43, 0.31, 0.25]); }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [key, data, size] of [['position', xyz, 3], ['color', colors, 3], ['uv', uvs, 2]]) geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
  geo.computeBoundingSphere();
  const road = new T.Mesh(geo, new T.ShaderMaterial({ side: T.DoubleSide, vertexColors: true, uniforms: { air: { value: 1 }, power: { value: 1 }, skin: { value: skin }, lengthM: { value: L } }, vertexShader: /* glsl */`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec3 c,eye,loc;varying vec2 lane;
 void main(){c=color;lane=uv;loc=position;vec4 p=modelViewMatrix*vec4(position,1.);eye=p.xyz;gl_Position=projectionMatrix*p;
 #include <logdepthbuf_vertex>
 }`, fragmentShader: /* glsl */`${atmosphere}
 uniform sampler2D sunDepth;uniform float omitRoad;
 float compareSun(vec2 uv,float x){ vec4 both=texture2D(sunDepth,uv); float delta=dot(mix(both.rg,both.ba,omitRoad),vec2(4080.,15.9375))-1600.+x; return smoothstep(13.,31.,delta); }
 float castLight(vec3 q){
  vec2 resolution=${lite ? 'vec2(1024.,512.)' : 'vec2(2048.,1024.)'};
  vec2 p=vec2(q.z+q.x/3.,q.y+q.x*7./12.)/vec2(6400.,3200.)+.5;
  vec2 k=p*resolution-.5,uv=(floor(k)+.5)/resolution,d=1./resolution; vec2 f=fract(k);
  float l=mix(compareSun(uv,q.x),compareSun(uv+vec2(d.x,0.),q.x),f.x);
  float r=mix(compareSun(uv+vec2(0.,d.y),q.x),compareSun(uv+d,q.x),f.x);
  return 1.-mix(l,r,f.y);
 }
 #include <logdepthbuf_pars_fragment>
 varying vec3 c,eye,loc;varying vec2 lane;uniform sampler2D skin;uniform float air,power,lengthM;
 void main(){
 #include <logdepthbuf_fragment>
 float depth=length(eye),x=abs(lane.x),s=lane.y;
 float shade=castLight(loc);
 vec3 panelSkin=texture2D(skin,vec2(.51,.01)+.48*fract(vec2(s*.005,loc.y*.028))).rgb;
 vec3 a=c*(.48+.65*shade*power);
 if(c.r>.96)a=c*.8;            // faroles y tiras de luz: en lineal y con bloom ya brillan (el prototipo usaba ×1,35)
 else if(x>15.9){
   float panel=abs(mod(s,6.)-3.);
   a*=.57+.43*smoothstep(.06,.23,panel);
   if(panel<.66)a*=.63;
   if(panel<.36&&mod(s,24.)<6.)a+=vec3(.84,.41,.13);
   if(x>17.35)a+=vec3(.086,.048,.029)*step(.36,fract(s*.08));
 }
 if(c.r<.55&&c.r>.11){
  a*=vec3(.6,.69,.79)+panelSkin*1.28;
  if(x>16.9&&c.r<.35)a+=vec3(.16,.103,.071)*step(.79,fract(s*.07))*step(.68,fract(loc.y*.18));
 }
 gl_FragColor=vec4(OUT(atmosphereAt(mix(a,vec3(.51,.445,.452),.74*(1.-exp(-depth*.00032*air))),normalize(loc-eyeLocal),depth,power)),1.);}` }));
  road.name = 'HELIX viaducto'; root.add(road);

  // ── Sombra del sol: profundidad ortográfica estática en espacio de estación (un texel = 3,125 m o 6,25 m) ──
  const W = lite ? 1024 : 2048, H = W / 2, unit = W / 6400;
  const depthAtlas = new Float32Array(W * H); depthAtlas.fill(-1600);
  const points = new Float32Array(24);
  const project = (k, x, y, z) => { points[k] = W * 0.5 + (z + x / 3) * unit; points[k + 1] = H * 0.5 + (y + x * 7 / 12) * unit; points[k + 2] = -x; };
  const stamp = (a, b, c) => {
    const u = points[a], v = points[a + 1], x = points[b], y = points[b + 1], s = points[c], t = points[c + 1];
    const xmin = Math.max(0, Math.floor(Math.min(u, x, s))), xmax = Math.min(W - 1, Math.ceil(Math.max(u, x, s)));
    const ymin = Math.max(0, Math.floor(Math.min(v, y, t))), ymax = Math.min(H - 1, Math.ceil(Math.max(v, y, t)));
    const A = x - u, B = y - v, Cc = s - u, D = t - v, det = A * D - B * Cc;
    if (Math.abs(det) < 0.001 || xmin > xmax || ymin > ymax) return;
    const iz = points[a + 2], dz = points[b + 2] - iz, ez = points[c + 2] - iz;
    for (let j = ymin; j <= ymax; j++) {
      let l = ((xmin + 0.5 - u) * D - (j + 0.5 - v) * Cc) / det, r = ((j + 0.5 - v) * A - (xmin + 0.5 - u) * B) / det;
      for (let i = xmin; i <= xmax; i++, l += D / det, r -= B / det) { if (l < 0 || r < 0 || l + r > 1) continue; const k = j * W + i; depthAtlas[k] = Math.max(depthAtlas[k], iz + l * dz + r * ez); }
    }
  };
  const faces = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6], [0, 1, 5, 4]];
  for (const batch of Object.values(batches)) for (const [m] of batch) {
    const e = m.elements; if (Math.abs(e[14]) > 4020 || Math.abs(e[13]) > 3000) continue;
    for (let i = 0; i < 8; i++) { const x = i & 1 ? 0.5 : -0.5, y = i & 2 ? 0.5 : -0.5, z = i & 4 ? 0.5 : -0.5; project(i * 3, e[12] + x * e[0] + y * e[4], e[13] + x * e[1] + y * e[5] + z * e[9], e[14] + x * e[2] + y * e[6] + z * e[10]); }
    for (const [a, b, c, d] of faces) { stamp(a * 3, b * 3, c * 3); stamp(a * 3, c * 3, d * 3); }
  }
  const pixels = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { const z = Math.round((1600 + depthAtlas[i]) * 16); pixels[4 * i + 2] = z >> 8; pixels[4 * i + 3] = z & 255; }
  for (let i = 0; i < all.length; i += 9) { for (let j = 0; j < 9; j += 3) project(j, all[i + j], all[i + j + 1], all[i + j + 2]); stamp(0, 3, 6); }
  for (let i = 0; i < W * H; i++) { const z = Math.round((1600 + depthAtlas[i]) * 16); pixels[4 * i] = z >> 8; pixels[4 * i + 1] = z & 255; }
  const sunDepth = new T.DataTexture(pixels, W, H, T.RGBAFormat);
  sunDepth.magFilter = sunDepth.minFilter = T.NearestFilter; sunDepth.needsUpdate = true;
  for (const mesh of root.children) { Object.assign(mesh.material.uniforms, root.userData.fx); mesh.material.uniforms.sunDepth = { value: sunDepth }; mesh.material.uniforms.omitRoad = { value: 0 }; }
  root.userData.sunDepth = sunDepth;
  root.userData.atmosphere = atmosphere;
  return root;
}

// ── Cielo: estrellas, Júpiter y Ganímedes (mapas del prototipo), sin sol visible. Gira con el anillo ──
function buildSky(T, atmosphere, fx, jTex, gTex, lite = false) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { ...fx, power: { value: 1 }, scaleSky: { value: 1 }, g: { value: gTex }, j: { value: jTex } },
    vertexShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 dir,wdir;void main(){dir=position;wdir=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */`${atmosphere}
#include <logdepthbuf_pars_fragment>
varying vec3 dir,wdir;uniform sampler2D g,j;uniform float power,scaleSky;
// planetas procedurales (tercera pasada): detalle fino a cualquier tamaño en pantalla, sin el grano de un mapa de 1024 px
float hs3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(hs3(i),hs3(i+vec3(1,0,0)),f.x),mix(hs3(i+vec3(0,1,0)),hs3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hs3(i+vec3(0,0,1)),hs3(i+vec3(1,0,1)),f.x),mix(hs3(i+vec3(0,1,1)),hs3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb3(vec3 p){ float a=.5,s=0.; for(int i=0;i<${lite ? 4 : 6};i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
vec3 ganyAl(vec3 n){
 float big=fb3(n*2.1+3.), m=smoothstep(.38,.62,big);                    // regiones oscuras antiguas / terreno estriado claro
 float dir=fb3(n*1.3+7.)*6.28;
 vec3 ax=normalize(vec3(cos(dir),.35,sin(dir)));
 float grooves=.5+.5*sin(dot(n,ax)*120.+fb3(n*6.)*3.);                  // surcos (sulci)
 vec3 dark=vec3(.33,.3,.27)*(.75+.5*fb3(n*14.)), light=vec3(.66,.64,.61)*(.9+.1*grooves)*(.85+.25*fb3(n*7.+2.));
 vec3 c=mix(dark,light,m);
 float cr=fb3(n*28.); c*=.85+.3*smoothstep(.55,.75,cr);                 // cráteres pequeños
 c*=.88+.24*fb3(n*95.+4.);                                                 // grano fino: escala de cientos de km
 for(int i=0;i<5;i++){ vec3 k=normalize(vec3(sin(float(i)*2.4+1.),cos(float(i)*3.7)*.7,cos(float(i)*1.9+.4)));  // cráteres de rayos brillantes
  float a=acos(clamp(dot(n,k),-1.,1.)); float rays=.5+.5*sin(atan(dot(n,cross(k,vec3(0,1,0))),dot(n,cross(k,cross(k,vec3(0,1,0)))))*19.+float(i));
  c+=vec3(.55,.58,.6)*(exp(-a*a*900.)+.35*exp(-a*7.)*rays*smoothstep(.2,.05,a)*.5); }
 c=mix(c,vec3(.86,.89,.93),smoothstep(.7,.88,abs(n.y))*.85);           // casquetes de escarcha
 return c;
}
// Planetas como esferas de verdad (cuarta pasada): intersección del rayo con una esfera que subtiende su ángulo real,
// normal en 3D y UNA sola luz para los dos, así la fase de Júpiter y la de Ganímedes coinciden y no parecen cromos pegados.
// Escala: la estación orbita Ganímedes a ~350 km (radio aparente 62°, casi medio cielo). Júpiter (Dear, 16 dic.): colosal, domina el
// lado izquierdo tras el horizonte de Ganímedes. Radio aparente JR (el real desde Ganímedes es 3,8°: licencia de cine).
// Su mapa es el horneado de EUROPA e ÍO (europa.js), con polo propio PJ: las bandas cruzan el cielo en diagonal.
const vec3 SUNP=normalize(vec3(.75,.5,-.45));
// Los dos cerca del eje −X del anillo (la vista de los ventanales izquierdos y del mirador): el giro solo los hace rodar.
// Júpiter a 20° del eje, Ganímedes a 55° al otro lado y delante, tapándole un tercio con su horizonte.
const vec3 GAN=normalize(vec3(-.574,-.754,-.32)), JUP=normalize(vec3(-.94,.315,.134));
const float JR=radians(40.);
const vec3 PJ0=normalize(vec3(.35,.25,.9));
float hitSphere(vec3 d,vec3 cdir,float ang,out vec3 N){
 float sr=sin(ang), b=dot(d,cdir), disc=b*b-(1.-sr*sr);
 if(b<=0.||disc<=0.){ N=vec3(0.); return -1.; }
 float t=b-sqrt(disc); N=(d*t-cdir)/sr; return disc;
}
vec3 jupiterAl(vec3 n){
 vec3 pj=normalize(PJ0-dot(PJ0,JUP)*JUP), e1=-JUP, e2=cross(pj,e1);
 float lat=asin(clamp(dot(n,pj),-1.,1.)), lon=atan(dot(n,e2),dot(n,e1))+epoch*.004;
 vec3 c=texture2D(j,vec2(fract(lon/6.2831853+.5),lat/3.14159265+.5)).rgb;
 c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.96)*vec3(1.02,1.,.96);              // algo menos saturado que en EUROPA: tras el aire del anillo, hacia el champán
 c*=.93+.14*fb3(vec3(lon*40.,lat*260.,1.7));                                 // grano fino de nubes cuando ocupa media pantalla
 return c;
}
vec3 jupiter(vec3 d,vec3 bg){
 vec3 N; float h=hitSphere(d,JUP,JR,N);
 float ca=dot(d,JUP), edgeA=acos(clamp(ca,-1.,1.))/JR;
 vec3 glow=vec3(.9,.72,.55)*exp(-max(0.,edgeA-1.)*38.)*step(1.,edgeA)*.3*max(0.,dot(-JUP,SUNP)+.7);   // velo de su atmósfera
 if(h<0.) return bg+glow;
 float l=dot(N,SUNP), mu=max(0.,dot(N,-d));
 vec3 c=jupiterAl(N)*(vec3(.014,.013,.016)+vec3(1.12,1.06,.98)*smoothstep(-.06,.5,l)*pow(max(.02,l),.55)*(.6+.4*pow(mu,.35)));
 c+=vec3(.55,.45,.36)*pow(1.-mu,5.)*smoothstep(-.1,.4,l)*.45;                // dispersión en el limbo
 return mix(bg,c,smoothstep(0.,.0003,h));
}
vec3 ganymede(vec3 d,vec3 bg){
 vec3 N; float h=hitSphere(d,GAN,radians(62.),N);
 if(h<0.) return bg;
 float l=dot(N,SUNP), mu=max(0.,dot(N,-d));
 vec3 al=ganyAl(N);
 vec3 c=al*(vec3(1.08,1.04,1.)*pow(max(0.,l),.9)+vec3(.05,.035,.02)*max(0.,dot(N,JUP)));   // luz del Sol y reflejo cálido de Júpiter en la noche
 c+=vec3(.6,.62,.66)*pow(1.-mu,9.)*max(0.,l)*.6;                              // hielo rasante en el borde
 return mix(bg,c,smoothstep(0.,.002,h));
}
void main(){
 #include <logdepthbuf_fragment>
 vec3 d=normalize(dir);vec3 p=floor(d*630.);
 float a=fract(sin(dot(p,vec3(37.1,97.3,17.7)))*4275.93);
 vec3 c=vec3(.008,.012,.026)+vec3(.78,.86,1.)*max(0.,(a-.996)*232.);
 c=jupiter(d,c);
 c=ganymede(d,c);                                                            // más cerca: tapa a Júpiter cuando se pone tras el horizonte
 gl_FragColor=vec4(OUT(atmosphereAt(c,localDir(normalize(wdir)),2600.,power)),1.);
}`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(40000, 48, 24), mat);
  sky.renderOrder = 10; sky.frustumCulled = false; sky.name = 'HELIX cielo';
  return sky;
}

// Materiales del juego dentro del aire del anillo: mismo cálculo de haces, bruma y aura que la ciudad
function haze(m, city) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    Object.assign(sh.uniforms, city.userData.fx);
    sh.vertexShader = 'varying vec3 vHxW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vHxW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = city.userData.atmosphere + 'varying vec3 vHxW;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>',
      '{ vec3 wd = vHxW - cameraPosition; float dp = length(wd); vec3 lc = pow(max(gl_FragColor.rgb / lin, vec3(0.)), vec3(1. / 2.2)); gl_FragColor.rgb = OUT(atmosphereAt(lc, localDir(wd / dp), dp, 1.)); }\n#include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => prevKey() + '|helixAir';
  return m;
}

// ── Vida de la ciudad (Dear, 16 dic.): luces que corren por las avenidas, transportes entre torres, zepelines y sondas ──
// Todo en coordenadas planas de estación (x, y, z = arco) y curvado al anillo como la ciudad; hijo del grupo de la ciudad.
const LIGHT_VS = /* glsl */`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float epoch, uFlow; attribute vec4 aLane; attribute vec4 aLook; attribute vec3 aTint; varying vec3 vTint; varying float vA;
  void main(){
    vec3 p = position;
    if (uFlow > .5) {                       // aLane: x, y, z0, velocidad (m/s; signo = sentido); aLook.w: 0 a lo largo, 1 de través
      float run = aLane.z + aLane.w * epoch;
      if (aLook.w < .5) p = vec3(aLane.x, aLane.y, mod(run + 6000., 12000.) - 6000.);
      else p = vec3(mod(run + 700., 1400.) - 700., aLane.y, aLane.x);
      float q = p.z / 5729.578, r = 5729.578 - p.y; p = vec3(p.x, 5729.578 - r * cos(q), r * sin(q));
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.); float d = -mv.z;
    float blink = aLook.y > 0. ? step(.82, fract(epoch * aLook.y + aLook.z)) : 1.;
    vA = blink * exp(-d * .00042) * smoothstep(6., 40., d);
    vTint = aTint;
    gl_PointSize = clamp(aLook.x * 1100. / d, 1.1, 9.);
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }`;
const LIGHT_FS = /* glsl */`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying float vA; varying vec3 vTint;
  void main(){
    #include <logdepthbuf_fragment>
    vec2 c = gl_PointCoord * 2. - 1.; float a = exp(-dot(c, c) * 3.2) * vA;
    if (a < .004) discard;
    gl_FragColor = vec4(vTint * a, 1.);
  }`;
function lightPoints(T, n, flow, fx) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aLane', new T.BufferAttribute(new Float32Array(n * 4), 4));
  g.setAttribute('aLook', new T.BufferAttribute(new Float32Array(n * 4), 4));
  g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new T.ShaderMaterial({
    uniforms: { epoch: fx.epoch, uFlow: { value: flow ? 1 : 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: LIGHT_VS,
    fragmentShader: LIGHT_FS,
  });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4;
  return pts;
}
function buildLife(T, rt, city, lite, own) {
  const group = new T.Group(); group.name = 'HELIX vida';
  const fx = city.userData.fx, frames = rt.frames, V = T.Vector3;
  let seed = 9047; const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const trackGap = (x, y, z) => { let d = 1e9; for (let i = 0; i < frames.length; i += 2) { const q = frames[i].local; d = Math.min(d, Math.hypot(q.x - x, q.y - y, q.z - z)); } return d; };

  // 1) luces de calle: corren por las avenidas a ras de suelo, casi invisibles salvo de cerca y entre la bruma
  {
    const lanes = [];
    for (let i = 0; i < 24; i++) { const x = (i - 12) * 55 + 27.5; if (Math.abs(x) < 500) lanes.push([x, 0]); }
    for (let j = 0; j < 200; j += 3) { const z = 5970 - j * 60 - 30; if (Math.abs(z) < 3400) lanes.push([z, 1]); }
    const per = lite ? 14 : 34, n = lanes.length * per, P = lightPoints(T, n, true, fx);
    const A = P.geometry.attributes.aLane.array, K = P.geometry.attributes.aLook.array, C = P.geometry.attributes.aTint.array;
    let k = 0;
    for (const [c, across] of lanes) for (let q = 0; q < per; q++, k++) {
      const dir = q % 2 ? 1 : -1, warm = rand();
      A.set([c + dir * 2.2, -828 + rand() * 2, rand() * 12000, dir * (9 + rand() * 9)], k * 4);
      K.set([0.9 + rand() * 0.5, 0, 0, across], k * 4);
      C.set(dir > 0 ? [1.0 * 0.55, 0.78 * 0.55, 0.52 * 0.55] : [0.9 * 0.45, 0.22 * 0.45, 0.12 * 0.45], k * 3);
      if (warm > 0.93) C.set([0.55, 0.62, 0.75], k * 3);
    }
    group.add(P); own.push(P.geometry, P.material);
  }
  // 1b) tráfico aéreo: corrientes rápidas a media altura entre las torres (faros blancos, pilotos rojos que laten)
  {
    const lanes = []; for (let i = 0; i < 24; i++) { const x = (i - 12) * 55 + 27.5; if (Math.abs(x) > 60 && Math.abs(x) < 480) lanes.push(x); }
    const per = lite ? 5 : 12, n = lanes.length * per * 2, P = lightPoints(T, n, true, fx);
    const A = P.geometry.attributes.aLane.array, K = P.geometry.attributes.aLook.array, C = P.geometry.attributes.aTint.array;
    let k = 0;
    for (const x of lanes) for (let q = 0; q < per; q++) {
      const dir = q % 2 ? 1 : -1, y = -690 + 150 * rand(), z0 = rand() * 12000, v = dir * (55 + rand() * 50);
      A.set([x + dir * 4, y, z0, v], k * 4); K.set([1.5, 0, 0, 0], k * 4); C.set([0.95, 0.88, 0.78], k * 3); k++;
      A.set([x + dir * 4, y + 0.8, z0 - dir * 9, v], k * 4); K.set([1.2, 1.1, rand(), 0], k * 4); C.set([1.0, 0.1, 0.05], k * 3); k++;
    }
    group.add(P); own.push(P.geometry, P.material);
  }
  // 1c) balizas rojas en las coronas de las torres altas, cada una a su ritmo
  {
    const B = city.userData.beacons || [], P = lightPoints(T, B.length, false, fx), pa = P.geometry.attributes.position.array, v = new V();
    B.forEach(([x, y, z], i) => { v.set(x, y, z); bend(v); pa.set([v.x, v.y, v.z], i * 3); P.geometry.attributes.aLook.array.set([2.2, 0.45 + 0.4 * rand(), rand(), 0], i * 4); P.geometry.attributes.aTint.array.set([1.0, 0.16, 0.08], i * 3); });
    group.add(P); own.push(P.geometry, P.material);
  }
  // 1d) trenes por los muelles de ambos costados (x ±694): ocho vagones con la franja de ventanas encendida
  const trains = [], cars = 8, tN = lite ? 2 : 4;
  const tBody = haze(new T.MeshStandardMaterial({ color: 0xb8aa9a, roughness: 0.5, metalness: 0.35 }), city);
  const tWin = new T.MeshStandardMaterial({ color: 0x221810, emissive: 0xffc27a, emissiveIntensity: 1.6 });
  const tGeo = new T.BoxGeometry(7, 5.5, 26), wGeo = new T.BoxGeometry(7.2, 1.3, 23).translate(0, 0.9, 0);
  const tMesh = new T.InstancedMesh(tGeo, tBody, tN * cars), wMesh = new T.InstancedMesh(wGeo, tWin, tN * cars);
  tMesh.frustumCulled = wMesh.frustumCulled = false; group.add(tMesh, wMesh); own.push(tGeo, wGeo, tBody, tWin);
  for (let i = 0; i < tN; i++) trains.push({ x: (i % 2 ? 1 : -1) * 694, z0: rand() * 6600, v: (i < 2 ? 1 : -1) * (38 + rand() * 18) });
  // 2) transportes por los corredores bajos (entre torres, bajo el viaducto): cápsulas con faros y piloto rojo
  const piers = frames.filter((q) => q.local.y < -540).map((q) => q.local.x);   // bajo el viaducto bajo hay pilas: los corredores las evitan
  const pods = [], podN = lite ? 36 : 84;
  const podMat = haze(new T.MeshStandardMaterial({ color: 0x5a5260, roughness: 0.45, metalness: 0.6, emissive: 0x241810 }), city);
  const podGeo = new T.CapsuleGeometry(1.6, 9, 3, 8).rotateX(Math.PI / 2);
  const podMesh = new T.InstancedMesh(podGeo, podMat, podN); podMesh.frustumCulled = false; group.add(podMesh); own.push(podGeo, podMat);
  const podL = lightPoints(T, podN * 2, false, fx); group.add(podL); own.push(podL.geometry, podL.material);
  for (let i = 0; i < podN; i++) {
    let x; do { x = (Math.floor(rand() * 18) - 9) * 55 + 27.5; } while (Math.abs(x) < 40 || piers.some((px) => Math.abs(px - x) < 26));
    const y = -775 + rand() * 70, v = (rand() < 0.5 ? -1 : 1) * (28 + rand() * 30);
    pods.push({ x, y, z0: rand() * 6400, v, ph: rand() * 6 });
    podL.geometry.attributes.aLook.array.set([1.6, 0, 0, 0, 1.2, 1.3, rand(), 0], i * 8);
    podL.geometry.attributes.aTint.array.set([1.0, 0.86, 0.66, 1.0, 0.12, 0.06], i * 6);
  }
  // 3) zepelines: lentos, altos, en pasillos que no cruzan el tablero (se comprueba con la ruta)
  const zeps = [], zepGeo = [], hullMat = haze(new T.MeshStandardMaterial({ color: 0xc9b8a4, roughness: 0.62, metalness: 0.15 }), city);
  const gondMat = haze(new T.MeshStandardMaterial({ color: 0x2d2630, roughness: 0.5, metalness: 0.5, emissive: 0xffa860, emissiveIntensity: 0.55 }), city);
  {
    const hull = new T.SphereGeometry(1, 28, 14).scale(17, 17, 70);
    const fins = []; for (let a = 0; a < 4; a++) fins.push(new T.BoxGeometry(1.2, 15, 16).translate(0, 19, -58).rotateZ(a * Math.PI / 2 + Math.PI / 4));
    const bands = [-30, -8, 14, 36].map((z) => new T.TorusGeometry(17.2 * Math.sqrt(1 - (z / 70) ** 2), 0.5, 6, 40).translate(0, 0, z));
    const body = mergeGeometries([hull, ...fins, ...bands].map((g) => { g.deleteAttribute('uv'); return g; })); [hull, ...fins, ...bands].forEach((g) => g.dispose());
    const gond = new T.BoxGeometry(6, 5, 26).translate(0, -18.5, 6); gond.deleteAttribute('uv');
    zepGeo.push(body, gond); own.push(body, gond, hullMat, gondMat);
    const cands = [];
    for (const x of [-620, -470, -320, 320, 470, 620]) for (const y of [-470, -400, -330, -250, -180, -100, -20, 60, 140]) {
      if (Math.hypot(x, y) > 1060) continue;
      let gap = 1e9; for (let z = -3000; z <= 3000; z += 100) gap = Math.min(gap, trackGap(x, y, z));
      if (gap > 105) cands.push([x, y, gap]);
    }
    cands.sort((a, b) => b[2] - a[2]);
    const picks = []; for (const c of cands) { if (picks.every((p) => Math.abs(p[0] - c[0]) > 140 || Math.abs(p[1] - c[1]) > 150)) picks.push(c); if (picks.length >= (lite ? 4 : 8)) break; }
    for (const [x, y] of picks) {
      const zg = new T.Group(), b = new T.Mesh(body, hullMat), gd = new T.Mesh(gond, gondMat); b.castShadow = true; zg.add(b, gd); group.add(zg);
      zeps.push({ g: zg, x, y, z0: rand() * 6000, v: (rand() < 0.5 ? -1 : 1) * (7 + rand() * 6), ph: rand() * 6 });
    }
    // un segundo zepelín por pasillo, a media vuelta del primero (Dear: más zepelines a lo largo de la carrera)
    for (const z of [...zeps]) { const zg = new T.Group(), b = new T.Mesh(body, hullMat), gd = new T.Mesh(gond, gondMat); b.castShadow = true; zg.add(b, gd); group.add(zg); zeps.push({ g: zg, x: z.x, y: z.y + 25, z0: z.z0 + 3300, v: z.v * 0.9, ph: z.ph + 2 }); }
  }
  // 4) carguero (Dear): llega desde el espacio por el costado al sol hasta un muelle exterior del anillo (bahía z −3375),
  // espera y se repite. Casco en coordenadas planas, curvado como todo lo demás. 420 m de eslora.
  const cargo = new T.Group(); cargo.name = 'HELIX carguero'; group.add(cargo);
  {
    const parts = { hull: [], box: [], dark: [], glow: [] };
    parts.hull.push(new T.BoxGeometry(34, 30, 360), new T.CylinderGeometry(4, 17, 50, 12).rotateX(-Math.PI / 2).translate(0, 0, 205));    // espina y proa
    parts.hull.push(new T.BoxGeometry(46, 44, 40).translate(0, 4, -190), new T.BoxGeometry(22, 26, 22).translate(0, 34, -180));          // popa y puente
    for (let r = 0; r < 7; r++) for (const [sx, sy] of [[-26, 0], [26, 0], [-26, 17], [26, 17], [0, 24]]) {
      if ((r * 5 + sx + sy) % 7 === 3) continue;
      parts.box.push(new T.BoxGeometry(17, 15, 40).translate(sx, sy, 150 - r * 46));
    }
    for (const [ex, ey] of [[-13, -9], [13, -9], [-13, 13], [13, 13]]) { parts.dark.push(new T.CylinderGeometry(9, 11, 22, 14).rotateX(Math.PI / 2).translate(ex, ey + 4, -218)); parts.glow.push(new T.CircleGeometry(8, 20).rotateY(Math.PI).translate(ex, ey + 4, -229.2)); }
    for (let r = 0; r < 9; r++) parts.dark.push(new T.BoxGeometry(40, 3, 6).translate(0, -16, 160 - r * 42));
    const mats = {
      hull: haze(new T.MeshStandardMaterial({ color: 0xcfc2b0, roughness: 0.55, metalness: 0.3 }), city),
      box: haze(new T.MeshStandardMaterial({ color: 0x8a5a58, roughness: 0.7, metalness: 0.2, vertexColors: true }), city),
      dark: haze(new T.MeshStandardMaterial({ color: 0x2c2630, roughness: 0.5, metalness: 0.6 }), city),
      glow: new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.25, 0.9), side: T.DoubleSide }),
    };
    const pal = [[0.83, 0.76, 0.68], [0.44, 0.24, 0.31], [0.58, 0.55, 0.62], [0.95, 0.73, 0.4], [0.3, 0.27, 0.33]];
    parts.box.forEach((g, i) => { const c = pal[(i * 7) % 5], n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set(c, k * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); });
    for (const [k, list] of Object.entries(parts)) {
      const g = mergeGeometries(list.map((q) => { q.deleteAttribute('uv'); if (k !== 'box') q.deleteAttribute('color'); return q; })); list.forEach((q) => q.dispose());
      const m = new T.Mesh(g, mats[k]); m.castShadow = k !== 'glow'; cargo.add(m); own.push(g, mats[k]);
    }
    // muelle: pórtico de vigas en el casco con luces de aproximación
    const dock = [], dz = -3375, dx = -1262, dy = -150;
    for (const sy of [-1, 1]) dock.push(new T.BoxGeometry(70, 8, 300).translate(dx - 30, dy + sy * 60, 0));
    for (const sz of [-1, 1]) dock.push(new T.BoxGeometry(70, 128, 10).translate(dx - 30, dy, sz * 150));
    dock.push(new T.BoxGeometry(14, 140, 320).translate(dx + 6, dy, 0));
    const dg = mergeGeometries(dock.map((q) => { q.deleteAttribute('uv'); return q; })); dock.forEach((q) => q.dispose());
    dg.translate(-dx, -dy, 0); const dMesh = new T.Mesh(dg, mats.dark); group.add(dMesh); own.push(dg);
    const v = new V(dx, dy, dz); bend(v); dMesh.position.copy(v); dMesh.quaternion.setFromAxisAngle(XA, -dz / R);
  }
  const cargoL = lightPoints(T, 12, false, fx); group.add(cargoL); own.push(cargoL.geometry, cargoL.material);
  { const K = cargoL.geometry.attributes.aLook.array, C = cargoL.geometry.attributes.aTint.array;
    for (let i = 0; i < 12; i++) { K.set(i < 4 ? [6, 0, 0, 0] : i < 8 ? [5, 0.5, i * 0.25, 0] : [7, 1.2, i * 0.1, 0], i * 4); C.set(i < 2 ? [1, 0.1, 0.05] : i < 4 ? [0.1, 1, 0.3] : i < 8 ? [1, 0.6, 0.25] : [0.9, 0.95, 1], i * 3); } }
  const cargoLocal = [[-17, 0, 150], [-17, 0, -150], [17, 0, 150], [17, 0, -150], [-40, -60, 0], [-40, 60, 0], [-40, -60, 140], [-40, 60, 140], [0, 50, -180], [0, -16, 230], [0, 18, 0], [0, -18, -100]];
  const cargoPath = (t) => {        // ciclo de 210 s: 150 de aproximación (frenando), 40 atracado, 20 de salida hacia atrás
    const c = (t + 60) % 210, dock = new V(-1490, -150, -3375), far = new V(-9500, 2200, -5200);
    if (c < 150) { const u = c / 150, e = 1 - (1 - u) ** 3; return far.clone().lerp(dock, e); }
    if (c < 190) return dock.clone();
    const u = (c - 190) / 20; return dock.clone().lerp(far, u * u * 0.4);
  };
  const zepL = lightPoints(T, zeps.length * 3, false, fx); group.add(zepL); own.push(zepL.geometry, zepL.material);
  zeps.forEach((_, i) => { zepL.geometry.attributes.aLook.array.set([3.2, 0.7, i * 0.3, 0, 3.2, 0.7, i * 0.3 + 0.5, 0, 2.4, 0, 0, 0], i * 12); zepL.geometry.attributes.aTint.array.set([1, 0.15, 0.08, 0.3, 1, 0.4, 1, 0.8, 0.55], i * 9); });
  console.info(`[SRS] HELIX vida: ${zeps.length} zepelines, ${podN} transportes`);

  const M = new T.Matrix4(), Qt = new T.Quaternion(), S1 = new V(1, 1, 1), p = new V(), turn = new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), Math.PI);
  const place = (x, y, z, back, out) => { p.set(x, y, z); bend(p); Qt.setFromAxisAngle(XA, -z / R); if (back) Qt.multiply(turn); return out ? out.compose(p, Qt, S1) : p; };
  const wrap = (z, span) => ((z % (2 * span)) + 3 * span) % (2 * span) - span;
  const tmp = new V(), off = new V();
  return {
    group, zeps,
    update(t) {
      trains.forEach((o, i) => {
        for (let c = 0; c < cars; c++) { const z = wrap(o.z0 + o.v * t - Math.sign(o.v) * c * 27.5, 3300); place(o.x, -727, z, o.v < 0, M); tMesh.setMatrixAt(i * cars + c, M); wMesh.setMatrixAt(i * cars + c, M); }
      });
      tMesh.instanceMatrix.needsUpdate = wMesh.instanceMatrix.needsUpdate = true;
      const pa = podL.geometry.attributes.position.array;
      pods.forEach((o, i) => {
        const z = wrap(o.z0 + o.v * t, 3200), y = o.y + 1.5 * Math.sin(t * 0.7 + o.ph);
        place(o.x, y, z, o.v < 0, M); podMesh.setMatrixAt(i, M);
        const dz = o.v > 0 ? 1 : -1;
        tmp.copy(place(o.x, y, z + dz * 6.5)); pa.set([tmp.x, tmp.y, tmp.z], i * 6);
        tmp.copy(place(o.x, y + 0.6, z - dz * 6.5)); pa.set([tmp.x, tmp.y, tmp.z], i * 6 + 3);
      });
      podMesh.instanceMatrix.needsUpdate = true; podL.geometry.attributes.position.needsUpdate = true;
      const za = zepL.geometry.attributes.position.array;
      zeps.forEach((o, i) => {
        const z = wrap(o.z0 + o.v * t, 3300), y = o.y + 4 * Math.sin(t * 0.13 + o.ph);
        place(o.x, y, z, o.v < 0, M); M.decompose(o.g.position, o.g.quaternion, off);
        const dz = o.v > 0 ? 1 : -1;
        tmp.copy(place(o.x, y + 17.5, z + dz * 10)); za.set([tmp.x, tmp.y, tmp.z], i * 9);
        tmp.copy(place(o.x, y, z - dz * 66)); za.set([tmp.x, tmp.y, tmp.z], i * 9 + 3);
        tmp.copy(place(o.x, y - 21.5, z + dz * 6)); za.set([tmp.x, tmp.y, tmp.z], i * 9 + 6);
      });
      zepL.geometry.attributes.position.needsUpdate = true;
      {   // carguero: rumbo hacia el muelle (eje +x local del casco = hacia la estación)
        const P0 = cargoPath(t), P1 = cargoPath(t + 0.5), dir = P1.sub(P0); if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0);
        const q = new T.Quaternion().setFromUnitVectors(new V(0, 0, 1), new V(1, 0.02, 0).lerp(dir.normalize(), 0.5).normalize());
        const at = P0.clone(); bend(at); const qa = new T.Quaternion().setFromAxisAngle(XA, -P0.z / R);
        cargo.position.copy(at); cargo.quaternion.copy(qa).multiply(q);
        const ca = cargoL.geometry.attributes.position.array;
        cargoLocal.forEach((l, i) => { tmp.set(...l).applyQuaternion(cargo.quaternion).add(cargo.position); ca.set([tmp.x, tmp.y, tmp.z], i * 3); });
        cargoL.geometry.attributes.position.needsUpdate = true;
      }
    },
  };
}

export function buildHelix(def, { world, own, srcMat, renderer }) {
  const T0 = performance.now();
  const rt = route(), { frames, Q, tilt } = rt, steps = frames.length;
  const lite = LITE;

  // ── Pista: la línea central y la vertical del prototipo, en coordenadas del mundo ──
  const W = frames.map((q) => ({ p: q.p.clone().applyQuaternion(Q), up: q.up.clone().applyQuaternion(Q) }));
  const Qi = Q.clone().invert(), _l = new THREE.Vector3();
  const upAt = (f) => { const x = f * steps, i = Math.floor(x) % steps, j = (i + 1) % steps, t = x - Math.floor(x); return W[i].up.clone().lerp(W[j].up, t).normalize(); };
  const gravUp = (p, out) => { _l.copy(p).applyQuaternion(Qi); return out.set(0, R - _l.y, -_l.z).normalize().applyQuaternion(Q); };
  const track = new Track(null, { points: W.map((w) => w.p), width: 32, inSectorOrder: false, sectors: [0, 0.25, 0.5, 0.75], upAt, gravUp, widen: 0 });
  track.gravUp = gravUp; track.loopRange = rt.loop; track.helixRoute = rt;
  track.mapTall = 1; track.mapPos = (x, y, z) => flat(_l.set(x, y, z).applyQuaternion(Qi));   // vista previa del Solar Map: el anillo desenrollado (la planta y el loop se leen)
  // gravedad de giro (Dear, 16 dic. 2026): dirección del giro en cada punto; ?nogiro la quita para comparar.
  // k = 0,28 deja el efecto en ±45 % del peso a 600 km/h (el Coriolis real a esa velocidad casi lo duplicaría o anularía)
  if (!new URLSearchParams(location.search).has('nogiro')) {
    const ctr = new THREE.Vector3(0, R, 0).applyQuaternion(Q), _r = new THREE.Vector3();
    track.spin = { w: SPIN, k: 0.28, dir: (p, out) => { _r.subVectors(p, ctr); _r.x = 0; const r = _r.length(); out.set(0, -_r.z, _r.y).divideScalar(r || 1); return r; } };
  }
  const F = track.frame(), L = track.length;

  // ── Ciudad del prototipo (grupo en coordenadas de estación, girado al mundo) ──
  const loader = new THREE.TextureLoader();
  const tex = (url) => { const t = loader.load(url); t.flipY = true; t.anisotropy = 4; own.push(t); return t; };
  const skin = tex('helix-skin.png'), glow = tex('helix-glow.png');
  const city = buildCity(THREE, skin, glow, lite, rt);
  city.rotation.x = tilt; city.updateMatrixWorld(true);
  world.add(city);
  city.traverse((o) => { if (o.isMesh) { own.push(o.geometry, o.material); o.userData.noChunk = true; } });
  own.push(city.userData.sunDepth);

  // ── Tablero del juego: grafito con las marcas de SARUS, muros de cerámica marfil y remate de titanio ──
  const MT = {
    deck: deckMaterial(srcMat('S6 | UV worn technology', (m) => m.color.setHex(0x3a3640))),
    guard: guardMaterial(srcMat('S6 | Pale mineral track', (m) => m.color.setHex(0xe6dccd))),
    edge: srcMat('S6 | Satin silver edges', (m) => m.color?.setHex(0xb9afa4)),
    under: srcMat('S6 | Charcoal structure', (m) => m.color.setHex(0x2a2430)),
    buoy: reflectorMaterial(def.paint.buoy), guide: amberGuideMaterial(def.paint.guide),
  };
  Object.values(MT).forEach((m) => own.push(m));
  // el tablero respira el mismo aire que la ciudad: haces, bruma baja y aura (antes quedaba negro y recortado a lo lejos)
  for (const k of ['deck', 'guard', 'edge', 'under']) haze(MT[k], city);
  // barrido con atributos de pista exactos (s, x, h, máscara): en el loop la planta no sirve para localizar vértices
  const sweep = (s0, s1, stp, prof, closed, kind, vScale = 20) => {
    const rows = Math.max(1, Math.round((s1 - s0) / stp)), m = prof.length;
    const pos = [], uv = [], idx = [], at = [];
    for (let r = 0; r <= rows; r++) {
      const s = s0 + (s1 - s0) * r / rows; track.sample(s, F);
      let mask = 0;
      if (kind === 'deck') { let ahead = 0; for (let d = 20; d <= 130; d += 10) ahead = Math.max(ahead, Math.abs(track.kappaAt(s + d))); mask = smooth(0.0065, 0.011, ahead) * (1 - smooth(0.004, 0.008, Math.abs(F.kappa))); }
      else if (kind === 'guard') mask = smooth(0.005, 0.009, Math.abs(F.kappa));
      prof.forEach(([x, h], k) => { pos.push(F.pos.x + F.right.x * x + F.up.x * h, F.pos.y + F.right.y * x + F.up.y * h, F.pos.z + F.right.z * x + F.up.z * h); uv.push(k / (m - 1), s / vScale); at.push(track.wrap(s), x, h, mask); });
    }
    const segs = closed ? m : m - 1;
    for (let r = 0; r < rows; r++) for (let k = 0; k < segs; k++) { const a = r * m + k, b = r * m + (k + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (kind) g.setAttribute('aTrack', new THREE.Float32BufferAttribute(at, 4));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const boxAt = (s, x, h, w, hh, d, list) => {
    track.sample(s, F);
    const bx = new THREE.BoxGeometry(w, hh, d);
    bx.applyMatrix4(new THREE.Matrix4().makeBasis(F.right.clone().negate(), F.up, F.tan));
    bx.translate(F.pos.x + F.right.x * x + F.up.x * h, F.pos.y + F.right.y * x + F.up.y * h, F.pos.z + F.right.z * x + F.up.z * h);
    const n = bx.attributes.position.count, at = new Float32Array(n * 4); for (let i = 0; i < n; i++) at.set([track.wrap(s), x, h, 0], i * 4);
    bx.setAttribute('aTrack', new THREE.BufferAttribute(at, 4));
    list.push(bx);
  };
  const parts = { deck: [], guard: [], edge: [], under: [], buoy: [], guide: [] };
  const wallL = [[-16.35, -0.05], [-16.35, 1.75], [-16.9, 1.95], [-17.4, 1.75], [-17.4, -0.7]];
  const wallR = wallL.map(([x, h]) => [-x, h]).reverse();
  parts.deck.push(sweep(0, L, 2.5, DECK_SOLID, true, 'deck', 32));
  parts.guard.push(sweep(0, L, 2.5, wallL, false, 'guard'), sweep(0, L, 2.5, wallR, false, 'guard'));
  parts.edge.push(sweep(0, L, 3, [[-17.45, 1.72], [-17.45, 1.98], [-16.3, 1.98]], false, null), sweep(0, L, 3, [[16.3, 1.98], [17.45, 1.98], [17.45, 1.72]], false, null));
  for (let s = 5; s < L; s += 24) for (const x of [-16.2, 16.2]) boxAt(s, x, 1.0, 0.28, 0.4, 1.3, parts.buoy);
  for (let s = 0; s < L; s += 14) boxAt(s, 0, 0.03, 0.28, 0.06, 3.2, parts.guide);
  const norm = (list) => list.map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.aTrack) g.setAttribute('aTrack', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; });
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const merged = mergeGeometries(norm(list), false); list.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(merged, MT[k]); mesh.receiveShadow = true; mesh.castShadow = k !== 'deck';
    mesh.name = 'HELIX ' + k; world.add(mesh); own.push(merged);
  }

  // ── Cielo que gira con el anillo ──
  let jTex = null;
  if (renderer) { const rt = jupiterMap(renderer); own.push(rt); jTex = rt.texture; }   // el mismo Júpiter horneado de EUROPA e ÍO
  const sky = buildSky(THREE, city.userData.atmosphere, city.userData.fx, jTex, null, lite);
  world.add(sky); own.push(sky.geometry, sky.material);

  // ── Vida: luces de avenida, transportes, zepelines (en la ciudad) y sondas junto a la pista ──
  const life = buildLife(THREE, rt, city, lite, own); city.add(life.group); city.userData.life = life;
  const drones = [], dN = lite ? 10 : 22, dMat = haze(new THREE.MeshStandardMaterial({ color: 0x3b3540, roughness: 0.4, metalness: 0.8, emissive: 0x1a0f08 }), city);
  const dGeo = mergeGeometries([new THREE.SphereGeometry(1.5, 14, 10), new THREE.TorusGeometry(2.9, 0.32, 6, 24).rotateX(Math.PI / 2), new THREE.BoxGeometry(7.5, 0.25, 0.6)].map((g) => { g.deleteAttribute('uv'); return g; }));
  const dMesh = new THREE.InstancedMesh(dGeo, dMat, dN); dMesh.frustumCulled = false; world.add(dMesh); own.push(dGeo, dMat);
  const dL = lightPoints(THREE, dN, false, city.userData.fx); world.add(dL); own.push(dL.geometry, dL.material);
  for (let i = 0; i < dN; i++) {
    const s = track.wrap((i + 0.3 + 0.4 * Math.sin(i * 7.1)) / dN * L), side = i % 2 ? 1 : -1;
    track.sample(s, F);
    drones.push({ c: F.pos.clone().addScaledVector(F.right, side * (46 + 26 * Math.abs(Math.sin(i * 3.7)))).addScaledVector(F.up, 14 + 20 * Math.abs(Math.sin(i * 1.9))), r: F.right.clone(), u: F.up.clone(), t: F.tan.clone(), ph: i * 1.7 });
    dL.geometry.attributes.aLook.array.set([1.5, 0.9, i * 0.37, 0], i * 4);
    dL.geometry.attributes.aTint.array.set(i % 3 ? [1, 0.62, 0.3] : [0.45, 0.8, 1], i * 3);
  }
  const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _dp = new THREE.Vector3(), _ds = new THREE.Vector3(1, 1, 1), _dy = new THREE.Vector3(0, 1, 0);
  const moveDrones = (time) => {
    const pa = dL.geometry.attributes.position.array;
    drones.forEach((d, i) => {
      const a = time * 0.35 + d.ph;
      _dp.copy(d.c).addScaledVector(d.t, 9 * Math.sin(a)).addScaledVector(d.r, 5 * Math.sin(a * 1.3)).addScaledVector(d.u, 2.5 * Math.sin(a * 2.1));
      _dq.setFromUnitVectors(_dy, d.u).multiply(new THREE.Quaternion().setFromAxisAngle(_dy, a * 0.6));
      dMesh.setMatrixAt(i, _dm.compose(_dp, _dq, _ds));
      pa.set([_dp.x + d.u.x * 1.9, _dp.y + d.u.y * 1.9, _dp.z + d.u.z * 1.9], i * 3);
    });
    dMesh.instanceMatrix.needsUpdate = true; dL.geometry.attributes.position.needsUpdate = true;
  };
  // ── Vigilancia de pista (Dear): naves pequeñas que patrullan las curvas más cerradas, listas para recoger a un piloto ──
  const watch = [], wN = lite ? 6 : 12;
  {
    const ks = []; for (let s = 0; s < L; s += 10) { track.sample(s, F); ks.push([Math.abs(F.kappa), s]); }
    ks.sort((a, b) => b[0] - a[0]);
    for (const [, s] of ks) { if (watch.length >= wN) break; if (watch.every((w) => Math.abs(track.delta(w.s0, s)) > 500)) watch.push({ s0: s - 120, side: watch.length % 2 ? 1 : -1, ph: watch.length * 1.3 }); }
  }
  const wMat = haze(new THREE.MeshStandardMaterial({ color: 0xd9d0c4, roughness: 0.4, metalness: 0.5 }), city);
  const wGeo = mergeGeometries([new THREE.CapsuleGeometry(1.3, 6, 3, 10).rotateX(Math.PI / 2), new THREE.BoxGeometry(7, 0.5, 2.4).translate(0, 0, -1.5), new THREE.CylinderGeometry(0.8, 0.8, 2.2, 10).rotateX(Math.PI / 2).translate(3.6, 0, -1.5), new THREE.CylinderGeometry(0.8, 0.8, 2.2, 10).rotateX(Math.PI / 2).translate(-3.6, 0, -1.5)].map((g) => { g.deleteAttribute('uv'); return g; }));
  const wMesh = new THREE.InstancedMesh(wGeo, wMat, wN); wMesh.frustumCulled = false; world.add(wMesh); own.push(wGeo, wMat);
  const wL = lightPoints(THREE, wN * 2, false, city.userData.fx); world.add(wL); own.push(wL.geometry, wL.material);
  for (let i = 0; i < wN; i++) { wL.geometry.attributes.aLook.array.set([2.2, 1.6, i * 0.21, 0, 2.2, 1.6, i * 0.21 + 0.5, 0], i * 8); wL.geometry.attributes.aTint.array.set([0.85, 0.92, 1, 0.25, 0.5, 1], i * 6); }
  const _wq = new THREE.Quaternion(), _wm = new THREE.Matrix4(), _wb = new THREE.Matrix4(), _wp = new THREE.Vector3(), _wo = new THREE.Vector3(1, 1, 1);
  const moveWatch = (time) => {
    const pa = wL.geometry.attributes.position.array;
    watch.forEach((w, i) => {
      const u = 0.5 - 0.5 * Math.cos(time * 0.16 + w.ph), s = w.s0 + 240 * u;              // va y viene por la curva
      track.sample(track.wrap(s), F);
      _wp.copy(F.pos).addScaledVector(F.right, w.side * (34 + 4 * Math.sin(time * 0.7 + w.ph))).addScaledVector(F.up, 15 + 3 * Math.sin(time * 0.5 + w.ph));
      const dir = Math.sin(time * 0.16 + w.ph) >= 0 ? 1 : -1;
      _wb.makeBasis(F.right.clone().multiplyScalar(-dir), F.up, F.tan.clone().multiplyScalar(dir)); _wq.setFromRotationMatrix(_wb);
      wMesh.setMatrixAt(i, _wm.compose(_wp, _wq, _wo));
      pa.set([_wp.x + F.up.x * 1.6, _wp.y + F.up.y * 1.6, _wp.z + F.up.z * 1.6, _wp.x - F.up.x * 1.4, _wp.y - F.up.y * 1.4, _wp.z - F.up.z * 1.4], i * 6);
    });
    wMesh.instanceMatrix.needsUpdate = true; wL.geometry.attributes.position.needsUpdate = true;
  };
  console.info(`[SRS] HELIX torre colgante a ${city.userData.spireClear.toFixed(0)} m del tablero`);

  // ── Circuito (Dear, 16 dic.): anillos de recarga (blindaje, cohetes y turbo) y filas de tres turbos azules ──
  // anillos: primer tramo, cima del loop (se cruza boca abajo) y última curva amplia (con ?rutavieja, sus sitios de antes)
  const rr = buildRaceRings(world, track, (track.length > 13000 ? [2750, 9200, 11850] : [2750, 7350, 10050]).map((q) => track.wrap(q)), own, { color: [1.0, 0.74, 0.42] });
  // turbos (además de la esfera grande de la recta de salida): siete filas; antes del mirador, a la vuelta, entrada al loop, subida del loop (contra la gravedad), bajada y recta de meta
  track.megaRows = (track.length > 13000 ? [2200, 3000, 5850, 8550, 10650, 13650] : [2200, 3650, 6750, 8850, 10450, 11850]).map((q) => track.wrap(q));
  // turbo doble (Dear, 16 dic.): esferas doradas en la recta antes del loop y al empezar la caída desde la cima; reaparecen en 0,9 s
  track.doubleRows = (track.length > 13000 ? [6900, 9450] : [5100, 7800]).map((q) => track.wrap(q));

  // ── Intro: los encuadres del prototipo (Horizonte → Ciudad → Panorámica) y llegada a la parrilla ──
  const view = (bx, by, bz, ax, ay, az, far = 900) => {
    const a = bz / R, r = R - by, p = new THREE.Vector3(bx, R - r * Math.cos(a), r * Math.sin(a));
    const d = new THREE.Vector3(ax, ay, az).normalize().applyAxisAngle(XA, -a);
    return [p.clone().applyQuaternion(Q), p.addScaledVector(d, far).applyQuaternion(Q)];
  };
  // Intro larga (Dear, 16 dic.): un solo plano continuo, sin cortes, para recrearse en la estación (se salta con Intro/Espacio).
  // Fuera del anillo con el carguero llegando → mirador y bahía de salida → dentro, sobre la ciudad hacia el loop →
  // planos del prototipo (Ciudad, Panorámica) → bajada a la parrilla.
  const introKeys = () => {
    const K = [
      [0.0, view(-2450, 40, -1250, 0.12, -0.04, -1, 1400), 58],
      [6.5, view(-2250, -80, -1850, 0.5, -0.08, -0.86, 1400), 54],
      [12.5, view(-1950, -230, -2080, 0.92, -0.08, 0.18), 50],
      [17.0, view(-1160, -300, -1875, 0.94, -0.12, 0.32), 54],
      [22.0, view(-520, -270, -1150, 0.35, 0.12, 1), 56],
      [27.0, view(-220, -370, 150, 0.25, -0.1, 1), 54],
      [31.0, view(98, -526, 1170, -0.585, 0.095, -1), 50],
      [34.5, view(70, -520, 1010, -0.56, 0.11, -1), 52],
      [36.6, view(166, -497, 1760, -0.535, 0.12, -1), 56],
    ];
    return K.map(([t, [a, b], f]) => [t, a, b, f]);
  };


  let spin = 0, t = 0;
  const fx = {
    gates: rr.gates,
    reset: () => rr.reset(),
    passRings: (ships, onPass) => rr.passRings(ships, onPass),
    update(dt, cam) {
      t += dt; spin += dt * SPIN;
      rr.update(dt); life.update(t); moveDrones(t); moveWatch(t);
      sky.position.copy(cam.position); sky.rotation.x = tilt - spin;     // el cielo gira al revés que el anillo
      city.userData.setView(cam, t);
    },
  };
  console.info(`[SRS] HELIX: ${(L / 1000).toFixed(2)} km, ciudad ${city.children.length} lotes, ${(performance.now() - T0).toFixed(0)} ms`);
  return { track, ground: () => -1e5, tunnel: false, bridges: 0, introKeys, fx, ownTunnel: false };
}
