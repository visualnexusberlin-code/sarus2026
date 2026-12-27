// ─────────────────────────────────────────────────────────────
//  SARUS · Solar Advanced Racing Union Series
//  Estados: loading → menu (cabecera SARUS) → map (Solar Map) / select (hangar) → intro (vuelo de águila)
//           → countdown → race → finished. TRAINING corre sobre los mismos estados de carrera.
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';

import { CONFIG } from './config.js';
import { Cabecera } from './cabecera.js';
import { installFogChunks, applyAtmosphere, skyUniforms, createSky, createMoonMaterial, earthMaterial, lavaMaterial, lavaUniforms, basaltMaterial, createWater, buildEnvironment } from './atmosphere.js';
import { terrainMaterial, seaMaterial, facadeMaterial, lunarFacadeMaterial, paintedMaterial, plantTrees } from './landscape.js';
import { CIRCUITS, circuitById } from './circuits.js';
import { Track, normName } from './track.js';
import { Ship } from './ship.js';
import { ChaseCamera, EagleFlight, CAM_MODES } from './camera.js';
import { Trails, Motes, Sparks, Rockets, IonTrail, EngineTrails, DamageFx } from './fx.js';
import { HUD, fmt } from './hud.js';
import { Input } from './input.js';
import { hint as ctlHint } from './controls.js';
import { initControlsUI } from './controlsui.js';
import { Audio } from './audio.js';
import { TouchControls, IS_TOUCH } from './touch.js';
import { FLEET, DEFAULT_SHIP, statsFor, traits } from './fleet.js';
import { Flyers } from './flyers.js';
import { AIDriver, resolveCollisions } from './ai.js';
import { Showroom } from './showroom.js';
import { Pickups, Missiles } from './pickups.js';
import { buildStructures } from './structures.js';
import { buildMars, marsSunDir } from './mars.js';
import { buildItaka } from './itaka.js';
import { fondear } from './insignia.js';
import { buildTharsis, tharsisSunDir } from './tharsis.js';
import { buildCassini, cassiniSunDir } from './cassini.js';
import { buildTiphares, tipharesSunDir } from './tiphares.js';
import { buildEuropa, europaSunDir } from './europa.js';
import { buildIo, ioSunDir } from './io.js';
import { buildMiranda, mirandaSunDir } from './miranda.js';
import { buildSkyline } from './skyline.js';
import { buildPhobos, phobosSunDir } from './phobos.js';
import { buildCeres, ceresSunDir } from './ceres.js';
import { buildEnceladus, enceladusSunDir } from './enceladus.js';
import { buildMercury, mercurySunDir } from './mercury.js';
import { buildTriton, tritonSunDir } from './triton.js';
import { buildPluto, plutoSunDir } from './pluto.js';
import { buildHelix, helixSunDir } from './helix.js';
import { buildLuna } from './luna.js';
import { CIUDAD2 } from './salas.js';
import { buildTorresJardin } from './arcadia_verde.js';
import { buildCosta } from './bosque.js';
import { pylonMaterial } from './landscape.js';
import { buildSelene } from './selene.js';
import { buildDeckDetail } from './deckdetail.js';
import { chunkWorld, thinInstances } from './chunks.js';
import { detailPlain } from './detail.js';
import { groundAO, contactShadows } from './contact.js';
import { SHADOW_ONLY } from './ship.js';
import { TrackPreview, rememberShape, shapeFor, sampleShape } from './trackshape.js';
import { QUALITY, LITE, setQuality } from './quality.js';
import { L as tr, LANG, setLang, applyDom, ord } from './i18n.js';
import { openAtlas, atlasEarn, atlasLine, atlasReset, jaqueSave, houseEarn, housesReset } from './atlas.js';
import { NODES, FAMILIES, LINEAGES, MOTTO } from './lore.js';
import { SolarMap } from './solarmap.js';
import { Training } from './training.js';
import { trackUniforms, setPaint, setWet, setWetShips, FOLLOWS_TRACK, deformGeometry, deckMaterial, guardMaterial, reflectorMaterial, amberGuideMaterial } from './dressing.js';

const DEC = tr(',', '.');   // separador decimal
applyDom();   // textos fijos del HTML en el idioma elegido (antes de que el código escriba los dinámicos)

installFogChunks();

// ?nolog: prueba sin búfer de profundidad logarítmico (con él, cada píxel escribe su profundidad a mano y la GPU
// del móvil no puede descartar pronto lo que queda tapado). Solo para medir en el dispositivo: puede dar parpadeos a lo lejos.
const NOLOG = new URLSearchParams(location.search).has('nolog');
const NOMID = new URLSearchParams(location.search).has('nomid');   // sin nivel intermedio de naves (ver updateLods)
const BUILD = document.querySelector('meta[name=build]')?.content || 'dev';
console.info(`[SRS] build ${BUILD}`);
// ── Renderer / escena ──
const canvas = document.getElementById('view');
let renderer;
window.__srsStage = 'webgl';
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', logarithmicDepthBuffer: !NOLOG });
} catch (e) {
  window.__srsFail?.(tr('Este visor no permite gráficos 3D (WebGL). Ábrelo en Chrome, Safari o Firefox, desde una web o el enlace del juego.', 'This viewer does not support 3D graphics (WebGL). Open it in Chrome, Safari or Firefox, from a website or the game link.'));
  throw e;
}
window.__srsStage = 'escena';
renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY.prStart));   // arranca prudente; la resolución adaptativa sube a 2 si sobra
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = QUALITY.shadows;
renderer.info.autoReset = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = CONFIG.atmosphere.exposure;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xcccccc, CONFIG.atmosphere.baseDensity);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, NOLOG ? 0.6 : 0.25, 30000);
scene.add(createSky());
scene.environmentIntensity = 0.85;

const sun = new THREE.DirectionalLight(0xffdcb4, 2.5);
sun.position.copy(CONFIG.atmosphere.sunDir).multiplyScalar(300);
sun.castShadow = QUALITY.shadows;
sun.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 900 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xd8cbb6, 0x241d18, 0.6);
scene.add(hemi);

// ── Post-proceso: bloom → tone mapping → grading (monocromo con rojo preservado, grano, viñeta) ──
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
// Oclusión ambiental en pantalla (N8AO, compatible con el búfer de profundidad logarítmico):
// contacto de naves con el tablero, juntas, cuadernas y pliegues del relieve. A media resolución.
const aoPass = new N8AOPass(scene, camera, innerWidth, innerHeight);
Object.assign(aoPass.configuration, { aoRadius: 4, distanceFalloff: 1.2, intensity: 3.4, gammaCorrection: false, halfRes: true, denoiseRadius: 10 });
aoPass.setQualityMode(IS_TOUCH ? 'Performance' : 'Low');
Object.assign(aoPass.configuration, { halfRes: true });
// sin «transparencyAware»: con él, N8AO volvía a dibujar todos los objetos transparentes (llamas, estelas, cristales: ~250 órdenes
// de dibujo por imagen) solo para que la oclusión no los oscureciera
aoPass.configuration.transparencyAware = false; aoPass.autoDetectTransparency = false;
composer.addPass(aoPass);
let aoOn = QUALITY.ao && !IS_TOUCH;
// qué escena va al compositor (circuito con AO, o el hangar sin ella)
function setView(sc, cam) {
  renderPass.scene = aoPass.scene = sc; renderPass.camera = aoPass.camera = cam;
  aoPass.enabled = aoOn && sc === scene; renderPass.enabled = !aoPass.enabled;
}
setView(scene, camera);
// saneado antes del bloom: un píxel NaN o infinito (un brillo especular desbordado en media precisión, una
// división por cero en algún shader) el bloom lo convierte en un cuadrado negro que parpadea; aquí se anula
// o se acota antes de que llegue a la cadena de desenfoque
const sanitize = new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; varying vec2 vUv;
    float sf(float x){ if (isnan(x)) return 0.0; if (isinf(x)) return x > 0.0 ? 4000.0 : 0.0; return x >= 0.0 ? min(x, 4000.0) : 0.0; }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(sf(c.r), sf(c.g), sf(c.b), c.a == c.a ? c.a : 1.0); }`,
});
composer.addPass(sanitize);
// profundidad de campo lejana (HELIX): lee la profundidad logarítmica que N8AO ya guarda; solo con AO (escritorio) y si la fase la pide
const dof = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uFar: { value: 60000 }, uMax: { value: 0 }, uF0: { value: 700 }, uF1: { value: 3500 }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tDepth; uniform float uFar, uMax, uF0, uF1; uniform vec2 uTexel; varying vec2 vUv;
    float coc(vec2 uv){ float w = exp2(texture2D(tDepth, uv).r * log2(uFar + 1.0)) - 1.0; return uMax * smoothstep(uF0, uF1, w) * (1.0 - smoothstep(18000.0, 30000.0, w)); }   // el cielo (40 km) queda nítido
    void main(){
      vec4 c = texture2D(tDiffuse, vUv); float r0 = coc(vUv);
      if (r0 < 0.3) { gl_FragColor = c; return; }
      vec3 acc = c.rgb; float wsum = 1.0;
      for (int i = 0; i < 16; i++) {
        float r = sqrt((float(i) + 0.5) / 16.0) * r0, a = float(i) * 2.39996;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uTexel;
        float w = smoothstep(r - 1.0, r + 0.5, coc(uv));          // lo nítido de delante no se derrama sobre el fondo
        acc += texture2D(tDiffuse, uv).rgb * w; wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, c.a);
    }`,
});
dof.enabled = false;
composer.addPass(dof);
const B = CONFIG.atmosphere.bloom;
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth * QUALITY.bloomScale, innerHeight * QUALITY.bloomScale), B.strength, B.radius, B.threshold);
// ligera: bloom a media resolución (la de serie) y sin los dos niveles más bajos, que a tan poca resolución
// se ven como cuadrados que parpadean alrededor de las estrellas y de las luces pequeñas
if (LITE) { bloom.bloomTintColors[3].setScalar(0.35); bloom.bloomTintColors[4].setScalar(0); }
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uSat: { value: CONFIG.atmosphere.saturation },
    uVignette: { value: 0.42 }, uGrain: { value: 0.045 }, uAberr: { value: 0.0 }, uBlur: { value: 0.0 },
    uTint: { value: new THREE.Vector3(1.045, 1.0, 0.925) }, uContrast: { value: 0.22 }, uRedKeep: { value: 1.0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uSat, uVignette, uGrain, uAberr, uBlur, uContrast, uRedKeep; uniform vec3 uTint;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 dc = vUv - 0.5;
      float ab = uAberr * dot(dc, dc);
      vec3 c = vec3(texture2D(tDiffuse, vUv - dc * ab).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + dc * ab).b);
      if (uBlur > 0.001) {
        vec3 acc = c;
        for (int i = 1; i < 7; i++) acc += texture2D(tDiffuse, vUv - dc * uBlur * float(i) * 0.01).rgb;
        c = mix(c, acc / 7.0, smoothstep(0.05, 0.45, length(dc)));
      }
      float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
      // monocromo cálido, pero los colores intensos (luces, esferas, bermellón) se conservan
      float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
      float chroma = (mx - mn) / max(mx, 0.05);
      float vivid = smoothstep(0.35, 0.75, chroma) * smoothstep(0.06, 0.25, mx);
      float red = smoothstep(0.06, 0.3, c.r - max(c.g, c.b));
      float s = mix(uSat, 1.0, max(red * uRedKeep, vivid * mix(0.5, 1.0, uRedKeep)));
      c = mix(vec3(L), c, s);
      c *= uTint;
      c = mix(c, c * c * (3.0 - 2.0 * c), uContrast);
      c = c * 0.965 + 0.014;
      float v = smoothstep(0.9, 0.25, length(dc * vec2(1.0, 0.85)));
      c *= mix(1.0 - uVignette, 1.0, v);
      c += (hash(vUv * vec2(1731.0, 977.0) + fract(uTime) * 91.0) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }`,
});
composer.addPass(grade);
// suavizado de bordes al final (el lienzo va sin antialias nativo por el posproceso)
const smaa = new SMAAPass(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
if (QUALITY.smaa) composer.addPass(smaa);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// estado de la resolución adaptativa (low: detalle reducido, se recuerda durante la sesión)
const perf = { pr: renderer.getPixelRatio(), acc: 0, n: 0, last: 0, good: 0, low: (() => { try { return sessionStorage.getItem('srs-low') === '1'; } catch (e) { return false; } })() };
// ── Estado global ──
const input = new Input();
input.touch = new TouchControls(input);
document.querySelectorAll('.panel [data-key]').forEach((b) => b.addEventListener('click', () => input.pressed.add(b.dataset.key)));
// ── Pantalla completa (si el navegador la permite: Android y escritorio; en iPhone no existe para páginas) ──
{
  const de = document.documentElement;
  const can = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  const isFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const toggle = () => {
    if (isFS()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' });
      p?.then?.(() => { try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) { /* sin bloqueo */ } }).catch(() => {});
    }
  };
  document.querySelectorAll('.fs-btn').forEach((b) => { b.hidden = !can; b.addEventListener('click', (e) => { e.stopPropagation(); toggle(); }); });
  if (!can) document.querySelectorAll('.topbtns .fs-btn').forEach((b) => b.remove());
  const sync = () => document.querySelectorAll('.fs-btn').forEach((b) => { b.classList.toggle('on', isFS()); b.setAttribute('aria-label', isFS() ? 'Salir de pantalla completa' : 'Pantalla completa'); });
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
}
// ── Idioma: español / inglés (recarga la página) ──
{
  document.querySelectorAll('[data-lang]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === LANG));
    b.addEventListener('click', () => { if (b.dataset.lang !== LANG) setLang(b.dataset.lang); });
  });
}
// ── Calidad gráfica: completa / ligera (recarga la página) ──
{
  const sync = () => {
    document.querySelectorAll('[data-quality]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.quality === 'lite') === LITE)));
    const qb = document.getElementById('qualityBtn'); if (qb) qb.textContent = `${tr('Gráficos', 'Graphics')} · ${LITE ? tr('ligeros', 'light') : tr('completos', 'full')}`;
  };
  document.querySelectorAll('[data-quality]').forEach((b) => b.addEventListener('click', () => { if ((b.dataset.quality === 'lite') !== LITE) setQuality(b.dataset.quality === 'lite'); }));
  document.getElementById('qualityBtn')?.addEventListener('click', () => setQuality(!LITE));
  // en un ordenador sin pantalla táctil, la calidad ligera solo puede venir de una preferencia guardada: se avisa en la portada
  const chip = document.getElementById('liteChip');
  if (chip && LITE && !IS_TOUCH) { chip.hidden = false; chip.addEventListener('click', () => setQuality(false)); }
  sync();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['countdown', 'race'].includes(G.state) && !G.paused) input.pressed.add('KeyP');
});
const audio = new Audio();
const G = { state: 'loading', track: null, ship: null, ships: [], ai: new Map(), chase: null, intro: null, hud: null, fx: {}, race: null, paused: false, time: 0, choice: DEFAULT_SHIP };
window.__srs = G; G.audio = audio; // gancho de depuración

// ── Progreso guardado en el navegador (sin cuentas ni datos personales) ──
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
};
// ── Campeonato: la ruta del Solar Map; cada circuito se desbloquea al terminar el anterior ──
const POINTS = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1];
// combate: puntúa aunque la nave acabe eliminada (impacto de cohete +2, eliminación +5)
const HIT_PTS = 2, KILL_PTS = 5;
const combatPts = (sh) => (sh.race?.hits || 0) * HIT_PTS + (sh.race?.kills || 0) * KILL_PTS;
const racePts = (sh, i) => (sh.out ? 0 : POINTS[i] || 0) + combatPts(sh);
{
  const url = new URLSearchParams(location.search).get('circuit');
  G.unlocked = new Set([CIRCUITS[0].id, ...store.get('sarus-unlocked', [])]);
  G.done = new Set(store.get('sarus-done', []));
  G.best = store.get('sarus-best', {});
  G.lens = store.get('sarus-len', {});
  if (url && circuitById(url).id === url) G.unlocked.add(url);
  G.circuitId = url && G.unlocked.has(url) ? url : CIRCUITS[0].id;
  G.pick = G.circuitId;
  G.cup = null;          // { round, results: [Map(nombre → puntos)] }
}
function unlock(id) {
  G.unlocked.add(id);
  store.set('sarus-unlocked', [...G.unlocked]);
  renderCircuitChips();
}
// el circuito más avanzado de la ruta que ya está abierto (RACE lleva directo a él)
function lastUnlocked() { return [...CIRCUITS].reverse().find((c) => G.unlocked.has(c.id)) || CIRCUITS[0]; }
function nextCircuit() {
  const i = CIRCUITS.findIndex((c) => c.id === G.circuitId);
  return CIRCUITS[i + 1] || null;
}


// ── Carga de modelos ──
const prog = document.getElementById('prog');
const startBtn = document.getElementById('startBtn');
const status = (t) => { startBtn.textContent = t; };
// ── Cabecera «Ignición» (cabecera.js): solo calidad completa; ?portada = ilustración de antes; si algo falla, también ──
let cab = null;
if (!LITE && !new URLSearchParams(location.search).has('portada')) {
  try {
    cab = G.cab = new Cabecera(renderer, { titulo: document.getElementById('cabTitle'), reducido: matchMedia('(prefers-reduced-motion: reduce)').matches });
    document.getElementById('title').classList.replace('cover', 'cab');
  } catch (e) { console.warn('[SRS] cabecera:', e); cab = G.cab = null; }
}
function cabFrame(dt) {
  try { cab.render(dt); } catch (e) { console.warn('[SRS] cabecera:', e); cabOff(); }
}
function cabOff() { cab = G.cab = null; document.getElementById('title').classList.replace('cab', 'cover'); if (G.state === 'menu') document.getElementById('menu').hidden = false; }
const setProg = (w) => { prog.style.width = w; cab?.progreso(parseFloat(w) / 100); };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

function b64ToBytes(b64) {
  const bin = atob(b64.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function gunzip(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error(tr('Este navegador no puede descomprimir el modelo (actualízalo)', 'This browser cannot decompress the model (please update it)'));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Texturas del GLB → data: URI. Algunos visores (vista previa de archivos) bloquean imágenes blob:,
// que es como three.js carga las texturas incrustadas; data: se acepta en todos.
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function inlineImages(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) return bytes;
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
  if (!json.images || !json.images.some((im) => im.bufferView !== undefined)) return bytes;
  const binStart = 20 + jsonLen + 8;
  for (const im of json.images) {
    if (im.bufferView === undefined) continue;
    const bv = json.bufferViews[im.bufferView], o = binStart + (bv.byteOffset || 0);
    im.uri = `data:${im.mimeType || 'image/png'};base64,${b64(bytes.subarray(o, o + bv.byteLength))}`;
    delete im.bufferView; delete im.mimeType;
  }
  let js = new TextEncoder().encode(JSON.stringify(json));
  const pad = (4 - (js.length % 4)) % 4;
  if (pad) { const t = new Uint8Array(js.length + pad); t.set(js); t.fill(0x20, js.length); js = t; }
  const rest = bytes.subarray(20 + jsonLen);
  const out = new Uint8Array(20 + js.length + rest.length);
  const o = new DataView(out.buffer);
  o.setUint32(0, 0x46546c67, true); o.setUint32(4, 2, true); o.setUint32(8, out.length, true);
  o.setUint32(12, js.length, true); o.setUint32(16, 0x4e4f534a, true);
  out.set(js, 20); out.set(rest, 20 + js.length);
  return out;
}

async function parseGLB(bytes, restricted = false) {
  // web y app: carga normal de GLTFLoader (sin copiar cada textura a base64: en el móvil eso duplicaba
  // decenas de MB en memoria durante la carga). La adaptación solo para el visor restringido (single.html).
  if (!restricted) return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  bytes = inlineImages(bytes);
  // Texturas vía <img> (blob:) en lugar de fetch+createImageBitmap: más compatible con visores restringidos.
  const cib = window.createImageBitmap;
  try { window.createImageBitmap = undefined; } catch (e) { /* noop */ }
  const p = new GLTFLoader().parseAsync(bytes.buffer, '');
  try { window.createImageBitmap = cib; } catch (e) { /* noop */ }
  return p;
}

// src = { inline: id del <script> con gzip+base64, url: .glb para desarrollo local }
async function loadModel(src, label, p0, p1) {
  let bytes;
  const el = document.getElementById(src.inline);
  status(`${label}…`); setProg(`${p0}%`); await nextFrame();
  if (el) bytes = await gunzip(b64ToBytes(el.textContent));
  else {
    const res = await fetch(src.url);
    if (!res.ok) throw new Error(`${src.url}: ${res.status}`);
    bytes = new Uint8Array(await res.arrayBuffer());
  }
  const gltf = await parseGLB(bytes, !!el);
  setProg(`${p1}%`);
  return gltf;
}

(async () => {
  const circuit = await loadModel(CONFIG.models.circuit, tr('Cargando circuito', 'Loading circuit'), 10, 45);
  const fleet = await loadModel(CONFIG.models.fleet, tr('Cargando flota', 'Loading fleet'), 50, 70);
  status(tr('Construyendo circuito…', 'Building circuit…')); await nextFrame();
  onLoaded(circuit, fleet);
})().catch((err) => {
  console.error(err);
  window.__srsFail?.(`No se pudo cargar: ${err?.message || err}`);
});
setTimeout(() => { if (G.state === 'loading') window.__srsFail?.(tr('La carga del modelo no termina. Recarga la página.', 'The model is taking too long to load. Reload the page.')); }, 90000);

function findScene(gltf, re) { return gltf.scenes.find((s) => re.test(normName(s))); }
function findNode(gltf, name) {
  for (const sc of gltf.scenes) {
    let hit = null;
    sc.traverse((o) => { if (!hit && (o.userData?.name || o.name) === name) hit = o; });
    if (hit) return hit;
  }
  return null;
}

function onLoaded(gltf, fleetGltf) {
  setProg('85%');
  G.circuitSrc = findScene(gltf, /Circuit/i) || gltf.scene;
  G.circuitSrc.updateMatrixWorld(true);

  G.chase = new ChaseCamera(camera);
  G.fx.motes = new Motes(scene);
  G.fx.sparks = new Sparks(scene);
  G.fx.damage = new DamageFx(scene);
  G.fx.ion = new IonTrail(scene);
  G.fx.engine = new EngineTrails(scene);

  buildCircuit(circuitById(G.circuitId));
  const track = G.track;

  // Flota: una nave por entrada de FLEET (nodo con el mismo nombre que en Blender)
  G.ships = FLEET.map((def) => {
    const node = findNode(fleetGltf, def.node);
    if (!node) { console.warn('[SRS] falta la nave', def.node); return null; }
    const sh = new Ship(node, track, { ...def, stats: statsFor(def) }, { lod: findNode(fleetGltf, def.node + '_lod'), mid: NOMID ? null : findNode(fleetGltf, def.node + '_mid') });
    scene.add(sh.root);
    sh.trails = new Trails(scene, 2);
    return sh;
  }).filter(Boolean);
  G.fleet = G.ships;
  console.info(`[SRS] flota: ${G.ships.map((s) => s.name).join(', ')}`);
  G.choice = Math.min(G.choice, G.ships.length - 1);

  G.hud = new HUD(track);
  for (const sh of G.ships) G.fx.engine.add(sh);
  const logos = G.ships.map((sh) => findNode(fleetGltf, 'LOGO_' + (sh.def.logo || sh.def.node.split('_')[0])));
  G.showroom = new Showroom(G.envs.saturn || scene.environment, G.ships, logos);
  // texturas de la flota a la GPU ya, durante la carga: si no, se suben la primera vez que las naves entran en cuadro
  // (al llegar la intro a la parrilla), y esa subida de golpe congelaba la imagen un instante
  { const tex = new Set(); const grab = (o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k in m) { const v = m[k]; if (v && v.isTexture) tex.add(v); } };
    for (const sh of G.ships) sh.root.traverse(grab);
    for (const t of tex) { try { renderer.initTexture(t); } catch (e) { /* textura sin imagen todavía */ } } }

  setPlayer(G.choice);
  resetRace();
  govRestore();
  G.intro.update(0);
  setProg('100%');
  showMenu();
}

// ── Circuito: atmósfera + pista + mundo. Se puede reconstruir en caliente (campeonato). ──
G.envs = {};
function disposeWorld() {
  if (!G.world) return;
  scene.remove(G.world);
  G.world.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    // también las texturas (solo liberan la GPU: si el GLB del circuito las vuelve a usar, se suben de nuevo)
    ms.forEach((m) => { for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v !== scene.environment) v.dispose(); } m.dispose(); });
  });
  for (const d of G.disposables || []) d.dispose?.();
  // las naves sobreviven al cambio de circuito, pero sus programas de shader (con la atmósfera anterior) no:
  // liberarlos evita que la GPU acumule cientos de programas tras varias carreras
  for (const sh of G.ships || []) sh.model.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
  G.world = null; G.disposables = [];
}

function applyLook(def) {
  const A = CONFIG.atmosphere;
  if (def.sunFrom === 'mars' && !def._sun) { def.atmosphere.sunDir = marsSunDir(); def._sun = true; }
  if (def.sunFrom === 'tharsis' && !def._sun) { def.atmosphere.sunDir = tharsisSunDir(); def._sun = true; }
  if (def.sunFrom === 'cassini' && !def._sun) { def.atmosphere.sunDir = cassiniSunDir(); def._sun = true; }
  if (def.sunFrom === 'tiphares' && !def._sun) { def.atmosphere.sunDir = tipharesSunDir(); def._sun = true; }
  if (def.sunFrom === 'europa' && !def._sun) { def.atmosphere.sunDir = europaSunDir(); def._sun = true; }
  if (def.sunFrom === 'io' && !def._sun) { def.atmosphere.sunDir = ioSunDir(); def._sun = true; }
  if (def.sunFrom === 'miranda' && !def._sun) { def.atmosphere.sunDir = mirandaSunDir(); def._sun = true; }
  if (def.sunFrom === 'phobos' && !def._sun) { def.atmosphere.sunDir = phobosSunDir(); def._sun = true; }
  if (def.sunFrom === 'ceres' && !def._sun) { def.atmosphere.sunDir = ceresSunDir(); def._sun = true; }
  if (def.sunFrom === 'enceladus' && !def._sun) { def.atmosphere.sunDir = enceladusSunDir(); def._sun = true; }
  if (def.sunFrom === 'mercury' && !def._sun) { def.atmosphere.sunDir = mercurySunDir(); def._sun = true; }
  if (def.sunFrom === 'triton' && !def._sun) { def.atmosphere.sunDir = tritonSunDir(); def._sun = true; }
  if (def.sunFrom === 'pluto' && !def._sun) { def.atmosphere.sunDir = plutoSunDir(); def._sun = true; }
  if (def.sunFrom === 'helix' && !def._sun) { def.atmosphere.sunDir = helixSunDir(); def._sun = true; }
  camera.far = def.far || 30000; camera.updateProjectionMatrix();
  grade.uniforms.uRedKeep.value = def.atmosphere.redKeep ?? 1;
  if (G.fx.rockets) G.fx.rockets.enabled = def.rockets !== false;
  if (G.fx.motes) {
    G.fx.motes.wind = def.wind ? new THREE.Vector3(...def.wind) : null;
    G.fx.motes.points.material.color.setHex(def.wind ? 0xd9a27c : 0xe8e4da);
    G.fx.motes.points.material.size = def.wind ? 0.22 : 0.16;
    G.fx.motes.points.visible = def.motes !== false;          // sin polvo flotante en las lunas sin aire (MIRANDA)
  }
  applyAtmosphere(def.atmosphere, scene, G.showroom?.scene);
  scene.fog.density = A.baseDensity;
  renderer.toneMappingExposure = A.exposure;
  bloom.strength = A.bloom.strength; bloom.radius = A.bloom.radius; bloom.threshold = A.bloom.threshold;
  const g = def.grade;
  grade.uniforms.uSat.value = A.saturation;
  grade.uniforms.uTint.value.set(...g.tint);
  grade.uniforms.uVignette.value = g.vignette;
  grade.uniforms.uGrain.value = g.grain;
  grade.uniforms.uContrast.value = g.contrast;
  const L = def.light;
  sun.color.setHex(L.sun); hemi.color.setHex(L.hemiSky); hemi.groundColor.setHex(L.hemiGround);
  G.light = L;
  // entornos: solo el del circuito actual y el del hangar (antes se acumulaban uno por circuito en la GPU)
  for (const k of Object.keys(G.envs)) {
    const e = G.envs[k];
    if (k === def.id || e === G.showroom?.scene.environment) continue;
    (e.userData.rt || e).dispose(); delete G.envs[k];
  }
  if (!G.envs[def.id]) G.envs[def.id] = buildEnvironment(renderer);
  scene.environment = G.envs[def.id];
  setPaint(def.paint); setWet(def);
  CONFIG.hoverMax = def.hoverMax || 5;
  CONFIG.wallGrip = def.wallGrip || null;
  CONFIG.fallOff = !!def.fallOff;
  CONFIG.slopeG = def.slopeG ?? 1;
  CONFIG.camTrackUp = !!def.camTrackUp;
  CONFIG.headlight = !!def.headlight;
  CONFIG.maxAmmo = def.maxAmmo ?? 2;    // cohetes acumulables (Plutón: sin límite de dos)
  document.body.dataset.circuit = def.id;
}

// Semilla por pieza dentro de una malla: componentes conexas (triángulos + vértices en la misma posición);
// cada una recibe un valor 0–1 según su centro. Así un bloque de ciudad fusionado tiene un color por edificio.
function pieceSeeds(g) {
  const pos = g.attributes.position, n = pos.count, par = new Int32Array(n);
  for (let i = 0; i < n; i++) par[i] = i;
  const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  const key = new Map();
  for (let i = 0; i < n; i++) { const k = `${Math.round(pos.getX(i) * 20)},${Math.round(pos.getY(i) * 20)},${Math.round(pos.getZ(i) * 20)}`; const o = key.get(k); if (o === undefined) key.set(k, i); else uni(i, o); }
  const idx = g.index ? g.index.array : null;
  if (idx) for (let t = 0; t < idx.length; t += 3) { uni(idx[t], idx[t + 1]); uni(idx[t], idx[t + 2]); }
  const acc = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); let a = acc.get(r); if (!a) acc.set(r, a = [0, 0, 0, 0]); a[0] += pos.getX(i); a[1] += pos.getY(i); a[2] += pos.getZ(i); a[3]++; }
  const seed = new Map(); for (const [r, a] of acc) { const x = a[0] / a[3], y = a[1] / a[3], z = a[2] / a[3]; seed.set(r, Math.abs(Math.sin(x * 12.9898 + z * 78.233 + y * 37.719) * 43758.5453) % 1); }
  const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = seed.get(find(i));
  return new THREE.BufferAttribute(out, 1);
}

// Rótulos de un circuito en espejo: se reflejan otra vez sobre su propio eje de lectura para que no salgan al revés
const MIRROR_TEXT = /deck numeral|MONOLITH \| designation|PITS \| identity/;
function unmirrorText(g, track, onDeck) {
  const P = g.attributes.position, N = g.attributes.normal;
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3());
  let ax;
  if (onDeck) {                                   // pintado en el tablero: se lee de lado a lado de la pista
    const o = track.orig; let bi = 0, bd = Infinity;
    for (let i = 0; i < o.length; i++) { const d = (o[i].x - c.x) ** 2 + (o[i].z - c.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const a = o[(bi + 1) % o.length], b = o[(bi - 1 + o.length) % o.length];
    ax = new THREE.Vector3(-(a.z - b.z), 0, a.x - b.x).normalize();
  } else {                                        // en un muro: el eje horizontal más largo del rótulo
    let sxx = 0, szz = 0, sxz = 0;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) - c.x, z = P.getZ(i) - c.z; sxx += x * x; szz += z * z; sxz += x * z; }
    const th = 0.5 * Math.atan2(2 * sxz, sxx - szz); ax = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
  }
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.addScaledVector(ax, -2 * v.clone().sub(c).dot(ax)); P.setXYZ(i, v.x, v.y, v.z); }
  if (N) for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(N, i); v.addScaledVector(ax, -2 * v.dot(ax)); N.setXYZ(i, v.x, v.y, v.z); }
  P.needsUpdate = true; if (N) N.needsUpdate = true;
}

function buildCircuit(def) {
  const t0 = performance.now();
  G.builds = (G.builds || 0) + 1;
  disposeWorld();
  G.circuit = def;
  G.circuitId = def.id;
  applyLook(def);
  const own = G.disposables = [];
  G.circuitFx = null; G.insignia = null; G.introKeys = null; G.introGround = null; G.flyers?.dispose(); G.flyers = null;
  if (def.generated) return buildGenerated(def, own, t0);
  const circuit = G.circuitSrc.clone(true);
  if (def.mirror) circuit.scale.x *= -1;          // SELENE: el trazado en espejo (las curvas cambian de lado respecto a ARCADIA)
  circuit.updateMatrixWorld(true);
  const arcadia = def.id === 'arcadia';

  // Limpieza de la escena del circuito
  const remove = [];
  let moonBig = null, moonSmall = null, lava = null;
  const land = [], obstacles = [];
  circuit.traverse((o) => {
    const n = normName(o);
    if (o.isCamera || /^CAM \||^FOCUS/.test(n)) remove.push(o);
    if (/reference-scale racer/i.test(n)) remove.push(o);
    if (/^ATMOSPHERE/.test(n)) remove.push(o);
    if (/immense pale moon/i.test(n)) moonBig = o;
    if (/small satellite/i.test(n)) moonSmall = o;
    if (/lava inlet/i.test(n)) lava = o;
    if (o.isMesh && (/basalt|LAND \| fractured/i.test(n) || /Basalt/.test(o.material?.name || ''))) land.push(o);
    if (o.isMesh && /^(LAND|COAST|CITY|MONOLITH)/.test(n)) obstacles.push(o);
  });
  remove.forEach((o) => o.parent && o.parent.remove(o));
  circuit.updateMatrixWorld(true);
  // huecos ocupados por las piezas del GLB (para no plantar torres encima)
  const avoidBoxes = [];
  if (def.city) circuit.traverse((o) => { if (o.isMesh && /^(MONOLITH|PITS|OVERPASS|Sector|CITY \| antenna|Pylon)/.test(normName(o))) avoidBoxes.push(new THREE.Box3().setFromObject(o)); });

  // Pista (antes de fusionar, necesita el mesh original del tablero)
  // Suelo bajo el trazado: rejilla de alturas máximas (8 m) de terreno, costa, ciudad y monolitos.
  // Mucho más rápido que lanzar rayos contra la cuenca entera; se calcula una vez por circuito.
  G.groundCache = G.groundCache || {};
  const groundFn = (pts) => {
    if (G.groundCache[def.id]) return G.groundCache[def.id];
    const C = 8, grid = new Map();
    const put = (x, z, y) => { const k = Math.floor(x / C) * 100003 + Math.floor(z / C); const v = grid.get(k); if (v === undefined || y > v) grid.set(k, y); };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
    for (const o of obstacles) {
      const g = o.geometry, pa = g.attributes.position, idx = g.index;
      const tc = idx ? idx.count / 3 : pa.count / 3;
      for (let t = 0; t < tc; t++) {
        A.fromBufferAttribute(pa, idx ? idx.getX(t * 3) : t * 3).applyMatrix4(o.matrixWorld);
        B.fromBufferAttribute(pa, idx ? idx.getX(t * 3 + 1) : t * 3 + 1).applyMatrix4(o.matrixWorld);
        Cc.fromBufferAttribute(pa, idx ? idx.getX(t * 3 + 2) : t * 3 + 2).applyMatrix4(o.matrixWorld);
        const span = Math.max(Math.abs(A.x - B.x), Math.abs(A.z - B.z), Math.abs(A.x - Cc.x), Math.abs(A.z - Cc.z), Math.abs(B.x - Cc.x), Math.abs(B.z - Cc.z));
        const steps = Math.min(60, Math.ceil(span / (C * 0.5)));
        for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps - i; j++) {
          const u = i / Math.max(1, steps), v = j / Math.max(1, steps), w = 1 - u - v;
          put(A.x * w + B.x * u + Cc.x * v, A.z * w + B.z * u + Cc.z * v, A.y * w + B.y * u + Cc.y * v);
        }
      }
    }
    const get = (x, z) => grid.get(Math.floor(x / C) * 100003 + Math.floor(z / C));
    const r = new THREE.Vector3(), t = new THREE.Vector3();
    const out = pts.map((p, i) => {
      const q = pts[(i + 1) % pts.length], pp = pts[(i - 1 + pts.length) % pts.length];
      t.subVectors(q, pp).setY(0).normalize(); r.set(-t.z, 0, t.x);
      let below = -1e9, above = 1e9;
      for (let x = -16; x <= 16; x += 8) {
        const h = get(p.x + r.x * x, p.z + r.z * x);
        if (h === undefined) continue;
        if (h <= p.y + 2) below = Math.max(below, h); else above = Math.min(above, h);
      }
      return { below, above };
    });
    G.groundCache[def.id] = out;
    return out;
  };
  const track = G.track = new Track(circuit, { relief: def.relief, inSectorOrder: def.inSectorOrder, groundFn });
  const st = track.stats;
  console.info(`[SRS] ${def.name}: ${track.length.toFixed(0)} m · cota ${st.minY.toFixed(0)}–${st.maxY.toFixed(0)} m · pendiente media ${(st.meanSlope * 100).toFixed(1)} % · máx ${(st.maxSlope * 100).toFixed(0)} %`);

  // Materiales del paisaje
  if (moonBig) {
    if (arcadia && def.moons && !def.moons.big) moonBig.visible = false;
    else if (def.earth) own.push(moonBig.material = earthMaterial());
    else own.push(moonBig.material = createMoonMaterial(0.6));
  }
  if (moonSmall && def.earth) moonSmall.visible = false;
  else if (moonSmall) {
    const M = arcadia ? def.moons?.small : null;
    own.push(moonSmall.material = M ? createMoonMaterial(M.haze, new THREE.Color(...M.tint)) : createMoonMaterial(0.62, new THREE.Color(0.5, 0.5, 0.48)));
  }
  if (lava) { if (arcadia || def.earth) lava.visible = false; else own.push(lava.material = lavaMaterial()); }
  const ground = arcadia ? terrainMaterial() : basaltMaterial();
  own.push(ground);
  land.forEach((m) => { m.material = ground; });
  // ARCADIA: el mar cubre las placas bajas de la cuenca y los bloques de servicio que había sobre ellas quedaban flotando
  // sobre el agua (cubos sueltos en el mar). Se quitan los que están sobre suelo sumergido.
  if (arcadia) {
    const sea = def.seaLevel ?? -66, rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), bb = new THREE.Box3(), c = new THREE.Vector3(), drop = [];
    circuit.updateMatrixWorld(true);
    circuit.traverse((o) => {
      if (!/^LAND \| utility block/.test(normName(o))) return;
      bb.setFromObject(o); if (bb.isEmpty()) return; bb.getCenter(c);
      rc.set(c.set(c.x, bb.min.y + 0.5, c.z), dn); const hit = rc.intersectObjects(land, false)[0];
      const gy = hit ? hit.point.y : -1e9;
      if (gy < sea + 0.5) drop.push(o);                     // sobre suelo sumergido: flotan o asoman sueltos del agua
    });
    drop.forEach((o) => o.parent?.remove(o));
    if (drop.length) console.info(`[SRS] ARCADIA: ${drop.length} bloques flotando sobre el mar retirados`);
  }
  const world = G.world = new THREE.Group();
  world.name = `WORLD ${def.name}`;

  // Plataformas de lanzamiento junto a cada monolito
  const pads = [];
  const ray = new THREE.Raycaster();
  const padGroup = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: def.pad, roughness: 0.7, metalness: arcadia ? 0.05 : 0.3 });
  own.push(padMat);
  circuit.traverse((o) => {
    const m = normName(o).match(/^MONOLITH (\d+) \| dark backbone/);
    if (m) {
      const p = o.getWorldPosition(new THREE.Vector3());
      const pad = new THREE.Vector3(p.x + 84, 400, p.z + 30);
      ray.set(pad, new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects(land, false)[0];
      const gy = hit ? hit.point.y : -110;
      const top = new THREE.Box3().setFromObject(o).min.y;
      pad.y = Math.max(gy, top);
      if (pad.y - gy > 1) {
        const h = pad.y - gy + 4;
        const geo = new THREE.CylinderGeometry(24, 30, h, 32); own.push(geo);
        const plat = new THREE.Mesh(geo, padMat);
        plat.position.set(pad.x, gy + h / 2 - 4, pad.z);
        plat.receiveShadow = true;
        padGroup.add(plat);
      }
      pads.push({ id: +m[1], pos: pad });
    }
  });
  pads.sort((a, b) => a.id - b.id);
  // ARCADIA ?ciudad2: cajas de cada monolito (todas sus piezas) para levantar en su sitio una torre jardín
  const monos = new Map();
  if (arcadia && CIUDAD2) circuit.traverse((o) => { const m = o.isMesh && normName(o).match(/^MONOLITH (\d+) \| (.*)/); if (!m || !/dark backbone/.test(m[2])) return; const b = new THREE.Box3().setFromObject(o); b.min.z -= 170; monos.set(+m[1], { id: +m[1], box: b }); });   // la torre crece detrás del lomo: la rampa curva sigue saliendo por delante
  let costa = null; const jardin = []; if (monos.size) buildTorresJardin({ world, own, monos: [...monos.values()], jardin });

  // Arbolado (antes de fusionar: necesita el terreno con sus matrices)
  if (arcadia && CIUDAD2) {                               // vegetación mediterránea con volumen (bosque.js); la ligera conserva la de siempre
    const s = plantTrees(world, land, track, 3000, true);
    if (s) costa = { sitios: s.sitios, orilla: s.orilla, jardin };
  } else if (arcadia) {
    const trees = plantTrees(world, land, track);
    if (trees) { console.info(`[SRS] árboles: ${trees.count}`); trees.group.traverse((o) => { if (o.isMesh) own.push(o.geometry); }); }
  }
  // Materiales por circuito: copia del original + retoques del tema (+ recoloreado por pieza)
  const baseCache = new Map(), ruleCache = new Map(), special = new Map();
  const baseMat = (m) => {
    if (baseCache.has(m.uuid)) return baseCache.get(m.uuid);
    let c;
    if (arcadia && /CITY \| graphite with lit windows/.test(m.name)) c = facadeMaterial(m);
    else if (def.earth && /CITY \| graphite with lit windows/.test(m.name)) c = lunarFacadeMaterial(m);
    else {
      c = m.clone();
      if (!arcadia) {
        if (/CITY \| graphite with lit windows/.test(m.name)) c.emissive?.setRGB(1.0, 0.66, 0.36);
        // SELENE: el hormigón claro de los pilones, bajo un sol sin atmósfera, quedaba como plástico blanco
        if (def.earth && /Ash concrete/.test(m.name)) { c.color.multiplyScalar(0.55); c.roughness = 0.9; c.metalness = 0.05; }
        if (/City arterial lights/.test(m.name)) c.emissive?.setRGB(1.0, 0.55, 0.25);
        if (/Muted cyan checkpoints/.test(m.name)) { c.emissive?.setRGB(0.1, 0.75, 0.8); c.emissiveIntensity = 2.2; }
      } else {
        const t = def.matTweaks?.[m.name];
        if (t) for (const [k, v] of Object.entries(t)) { if (c[k]?.isColor) c[k].setHex(v); else c[k] = v; }
      }
    }
    own.push(c); baseCache.set(m.uuid, c);
    return c;
  };
  const themed = (o, n) => {
    const src = o.material;
    if (arcadia && def.recolor) {
      for (let r = 0; r < def.recolor.length; r++) {
        const [on, mn, col] = def.recolor[r];
        if (!on.test(n) || !mn.test(src.name)) continue;
        const k = r + '|' + src.uuid;
        if (!ruleCache.has(k)) {
          let c;
          if (col?.pilon) c = pylonMaterial(baseMat(src));
          else if (typeof col === 'object') c = paintedMaterial(baseMat(src), col.paint, col.cell);
          else { c = baseMat(src).clone(); c.color.setHex(col); c.map = null; c.metalnessMap = null; c.metalness = Math.min(c.metalness, 0.12); c.roughness = Math.max(c.roughness, 0.6); }
          own.push(c); ruleCache.set(k, c);
        }
        return ruleCache.get(k);
      }
    }
    return baseMat(src);
  };
  const matFor = (base, kind) => {
    const k = kind + '|' + base.uuid;
    if (!special.has(k)) {
      const m = kind === 'deck' ? deckMaterial(base) : kind === 'guard' ? guardMaterial(base)
        : kind === 'reflector' ? reflectorMaterial(def.paint.buoy) : amberGuideMaterial(def.paint.guide);
      special.set(k, m); own.push(m);
    }
    return special.get(k);
  };

  // Fusión de geometría estática por material → ~20 draw calls en lugar de ~1400
  // + relieve aplicado a todo lo que cuelga de la pista, y materiales de color para asfalto, muros y balizas
  const keep = new Set([moonBig, moonSmall, lava].filter(Boolean));
  const groups = new Map();
  const toRemove = [], footCand = [];
  // rejilla de alturas del terreno (antes de fusionar): la oclusión y la sombra de pie se miden desde el suelo real,
  // no desde la base de la pieza (los bloques del modelo están enterrados varios metros y el oscurecido quedaba bajo tierra)
  const HC = 24, hfield = new Map(), hk = (x, z) => Math.floor(x / HC) + ',' + Math.floor(z / HC), _hv = new THREE.Vector3();
  for (const o of land) { o.updateMatrixWorld(true); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { _hv.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const k = hk(_hv.x, _hv.z); if (!(hfield.get(k) >= _hv.y)) hfield.set(k, _hv.y); } }
  const plainY = arcadia ? null : (def.seaLevel ?? -66);
  const groundUnder = (bb) => {
    let g = -Infinity; for (const [x, z] of [[bb.min.x, bb.min.z], [bb.max.x, bb.min.z], [bb.min.x, bb.max.z], [bb.max.x, bb.max.z], [(bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2]]) { const v = hfield.get(hk(x, z)); if (v !== undefined) g = Math.max(g, v); }
    if (plainY !== null) g = Math.max(g, plainY);
    return g > bb.min.y - 1 && g < bb.min.y + 40 ? g : null;   // la pieza toca el suelo (o está algo enterrada)
  };
  trackUniforms.uLen.value = track.length;
  const trackBox = new THREE.Box3().setFromArray(track.orig.flatMap((p) => [p.x, p.y, p.z])).expandByScalar(200);
  circuit.traverse((o) => {
    if (!o.isMesh || keep.has(o)) return;
    const n = normName(o);
    if (def.city === 'luna' && (land.includes(o) || /^(LAND|COAST|CITY|MONOLITH)/.test(n))) { toRemove.push(o); return; }   // base minera: terreno y piezas propios (luna.js); la pista ya se ha calculado con los de siempre
    if (arcadia && CIUDAD2 && /^MONOLITH/.test(n) && !/curved launch ribbon|ground plant|designation/.test(n)) { toRemove.push(o); return; }   // ?ciudad2: el lomo y sus piezas dejan sitio a la torre jardín (arcadia_verde.js)
    if (/^TECH \| guiding edge light/.test(n)) { toRemove.push(o); return; }   // duplicaba la línea luminosa (parpadeo)
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const tm = arcadia ? themed(o, n) : null;
    if (tm?.userData.painted) g.setAttribute('aSeed', pieceSeeds(g));   // un color por pieza (no por celda del mundo)
    if (!g.index) { const idx = []; for (let i = 0; i < g.attributes.position.count; i++) idx.push(i); g.setIndex(idx); }
    if (o.matrixWorld.determinant() < 0) {          // geometría horneada en espejo
      if (MIRROR_TEXT.test(n)) unmirrorText(g, track, /deck numeral/.test(n));   // rótulos: segunda reflexión → se leen bien (y el sentido de los triángulos vuelve solo)
      else { const ix = g.index.array.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    }
    let kind = null;
    let mat = land.includes(o) ? ground : themed(o, n);
    // pie de cada pieza (edificios, monolitos, torres): base por vértice para la oclusión de contacto
    if (!land.includes(o) && !FOLLOWS_TRACK(n) && !/racing deck|GUARD|TRACK \||guide|light|lamp/i.test(n)) {
      g.computeBoundingBox(); const bb = g.boundingBox, hh = bb.max.y - bb.min.y;
      if (hh > 14) {
        const gy = groundUnder(bb);
        g.setAttribute('aB', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(gy ?? bb.min.y), 1));
        if (gy !== null && Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 6) { const b2 = bb.clone(); b2.userData = { gy }; footCand.push(b2); }
      } else g.setAttribute('aB', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));   // 0 = sin suelo: mismo formato, se fusiona con el resto
    }
    if (/racing deck/i.test(n)) kind = 'deck';
    else if (/^GUARD \| tapered curve wall/.test(n)) kind = 'guard';
    else if (/^TRACK \| reflector/.test(n)) kind = 'reflector';
    else if (/^Center guide/.test(n)) kind = 'guide';
    if (kind) mat = matFor(mat, kind);
    if (kind === 'guide') kind = null;
    g.computeBoundingBox();
    if (FOLLOWS_TRACK(n) && g.boundingBox.intersectsBox(trackBox)) deformGeometry(g, track, kind, CONFIG.relief.enabled);
    else if (kind) deformGeometry(g, track, kind, false);
    const key = mat.uuid + '|' + Object.keys(g.attributes).sort().join(',');
    if (!groups.has(key)) groups.set(key, { mat, geos: [] });
    groups.get(key).geos.push(g);
    toRemove.push(o);
  });
  toRemove.forEach((o) => o.parent.remove(o));
  for (const { mat, geos } of groups.values()) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.receiveShadow = true;
    merged.computeBoundingSphere();
    own.push(merged);
    world.add(mesh);
  }
  // sombras de contacto bajo cada pieza que toca el suelo
  {
    const feet = [];
    for (const bb of footCand) {
      const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, hh = bb.max.y - bb.min.y, m = Math.min(40, 8 + hh * 0.08);
      feet.push({ x: cx, z: cz, y: bb.userData.gy, rx: hx + m, rz: hz + m });
    }
    contactShadows(world, feet, own, { strength: 0.8, name: 'CITY | sombras de pie' });
    console.info(`[SRS] sombras de contacto: ${feet.length}/${footCand.length}`);
  }
  for (const o of keep) { o.parent?.remove(o); o.matrix.copy(o.matrixWorld); o.matrix.decompose(o.position, o.quaternion, o.scale); world.add(o); }
  const water = createWater(def.seaLevel ?? -66);
  if (arcadia) { water.material.dispose(); water.material = seaMaterial(); }
  else if (def.earth) { water.material.dispose(); water.material = basaltMaterial(); water.material.color.set(0x2e2e32); water.receiveShadow = true; }   // SELENE: el «mar» es llanura de basalto con cráteres, no un espejo negro
  own.push(water.geometry, water.material);
  if (def.city === 'luna') water.visible = false;
  world.add(water, padGroup);
  scene.add(world);
  if (def.city === 'luna') {                    // la nave-taller ocupa el sitio exacto del túnel
    G.structures = buildStructures(world, track, def.structures, { openTunnel: true });
    const luna = buildLuna(world, track, own, pads, def.atmosphere.sunDir, G.structures.tunnel); G.introKeys = luna.introKeys; G.circuitFx = luna.fx;   // la rueda de cangilones y el rotor giran
  } else G.structures = buildStructures(world, track, def.structures);
  if (def.city === 'selene') buildSelene(world, track, own, avoidBoxes, def.seaLevel ?? -66);
  G.structures.group.traverse((o) => { if (o.isMesh) own.push(o.geometry, o.material); });
  console.info('[SRS] túnel', G.structures.tunnel, 'puentes', G.structures.bridges);

  if (!G.fx.rockets) G.fx.rockets = new Rockets(scene, pads);
  else if (!G.fx.rockets.pads.length || CIUDAD2) G.fx.rockets.pads = pads;   // ?ciudad2: cada circuito con sus plataformas (antes se quedaban las del primero que se cargaba)
  if (CIUDAD2) G.fx.rockets.smoke.mat.uniforms.uColor.value.setRGB(...(def.city === 'luna' ? [0.3, 0.33, 0.39] : [1, 0.99, 0.95]));   // sobre el cielo oscuro de la base el humo blanco quemaba
  G.fx.rockets.enabled = def.rockets !== false;
  if (costa) G.circuitFx = buildCosta({ ...costa, world, own, renderer, track, sol: def.atmosphere.sunDir, evita: [G.structures?.tunnel && [G.structures.tunnel.s, G.structures.tunnel.s + G.structures.tunnel.len]] });   // con las estructuras ya puestas: las jardineras las respetan
  if (def.skyline) buildSkyline(world, track, def.earth ? () => (def.seaLevel ?? -66) : null, def.skyline, own);   // SELENE (pie sobre la llanura de basalto), ARCADIA: siluetas lejanas también en los circuitos de archivo
  finishCircuit(def, world, track, t0, own);
}

// Material del GLB por nombre (copia), para los circuitos generados
function srcMat(name, tweak) {
  let found = null;
  G.circuitSrc.traverse((o) => { if (!found && o.isMesh && o.material?.name === name) found = o.material; });
  const m = found ? found.clone() : new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.6 });
  tweak?.(m);
  return m;
}

// Circuito generado (OLYMPUS-3): mundo propio, sin el GLB
function buildGenerated(def, own, t0) {
  const world = G.world = new THREE.Group();
  world.name = `WORLD ${def.name}`;
  const r = ({ itaka: buildItaka, mars: buildMars, tharsis: buildTharsis, cassini: buildCassini, tiphares: buildTiphares, europa: buildEuropa, io: buildIo, miranda: buildMiranda, phobos: buildPhobos, ceres: buildCeres, enceladus: buildEnceladus, mercury: buildMercury, triton: buildTriton, pluto: buildPluto, helix: buildHelix })[def.generated](def, { world, own, srcMat, renderer });
  const track = G.track = r.track;
  trackUniforms.uLen.value = track.length;
  scene.add(world);
  if (def.skyline) buildSkyline(world, track, r.ground, def.skyline, own);   // siluetas industriales lejanas (skyline.js)
  const own_tube = def.generated === 'itaka' || !!r.ownTunnel;          // NUEVA-ITAKA trae su propio tubo continuo: sin túnel ni puentes añadidos
  G.structures = buildStructures(world, track, def.structures, { tunnel: own_tube ? false : (r.tunnel || false), bridges: own_tube ? 0 : (r.bridges ?? 2), ground: r.ground, rock: true });
  if (own_tube) G.structures.tunnel = r.tunnel;
  G.structures.group.traverse((o) => { if (o.isMesh) own.push(o.geometry, o.material); });
  G.circuitFx = r.fx; G.introKeys = r.introKeys; G.introGround = r.introGround ? r.ground : null; G.circuitDbg = r.dbg;
  if (G.fx.rockets) G.fx.rockets.enabled = false;
  finishCircuit(def, world, track, t0, own);
}

// Parte común: relieve del tablero, esferas, cohetes-arma y reenlazar naves y HUD con la pista nueva
function finishCircuit(def, world, track, t0, own) {
  const tn = G.structures?.tunnel;
  const dd = buildDeckDetail(world, track, def.deckDetail || {}, { skip: [[track.length - 140, track.length], ...(tn && !def.deckInTunnel ? [[tn.s, tn.s + tn.len]] : [])] });
  console.info(`[SRS] relieve del tablero: ${dd.pieces} piezas`);
  if (!G.fx.rockets) G.fx.rockets = new Rockets(scene, []);
  G.pickups = new Pickups(world, track, { mega: def.mega, megaAt: def.megaAt });
  G.missiles = new Missiles(world, track, { sparks: G.fx.sparks, smoke: G.fx.rockets.smoke });

  G.insignia = fondear(def, world, own, track);               // nave insignia SARUS junto a la estación (solo escenario, insignia.js)

  // lo que ya existía apunta a la pista nueva
  for (const sh of G.fleet || G.ships || []) { sh.branch = null; sh.track = track; sh.frame = track.frame(); }   // sin desvío pendiente: reset() volvería a la pista anterior (dic. 2026: naves que salían fuera del circuito)
  G.hud?.setTrack(track);
  rememberShape(def.id, track, G.structures?.tunnel);          // trazado para la vista previa del Solar Map
  if (G.lens[def.id] !== Math.round(track.length)) { G.lens[def.id] = Math.round(track.length); store.set('sarus-len', G.lens); }
  // fases del modelo original (ARCADIA, SELENE): las estructuras lisas ganan despiece, suciedad y relieve en el shader
  if (!def.generated && !new URLSearchParams(location.search).has('nodetail')) { const nd = detailPlain(world, def.id === 'saturn' ? { grime: 0.22, seam: 0.5, vary: 0.14 } : { grime: 0.26, seam: 0.34, vary: 0.08 }); console.info(`[SRS] detalle de superficie en ${nd} materiales`); }
  if (!def.generated) { const done = new Set(); world.traverse((m) => { if (!m.isMesh || !m.geometry.attributes.aB || done.has(m.material) || !m.material.isMeshStandardMaterial) return; done.add(m.material); groundAO(m.material, { reach: 30, floor: 0.3, key: 'pieceAO' }); }); }
  if (!new URLSearchParams(location.search).has('nochunk')) { const ck = chunkWorld(world, LITE ? { cell: 380 } : { cell: 640, perCell: 12000, minTris: 24000, maxCells: 49 }); G.chunkInfo = ck; console.info(`[SRS] mundo troceado: ${ck.meshes} mallas en ${ck.chunks} celdas`); if (perf.low) thinInstances(world); }
  console.info(`[SRS] ${def.name} construido en ${(performance.now() - t0).toFixed(0)} ms`);
}

// ── Jugador y parrilla ──
function setPlayer(i) {
  G.fleet.forEach((s) => { s.player = false; s.removeEngineLight(); s.assist = 0; });
  G.ship = G.fleet[i];
  // versión ligera: corre una parrilla reducida (la nave elegida + rivales que rotan de carrera en carrera)
  const field = alive();
  if (QUALITY.rivals < field.length - 1) {
    const others = field.filter((s) => s !== G.ship);
    const k0 = (G.raceSeed = ((G.raceSeed ?? Math.floor(Math.random() * others.length)) + QUALITY.rivals) % others.length);
    const pick = [...others.slice(k0), ...others.slice(0, k0)].slice(0, QUALITY.rivals);
    G.ships = [G.ship, ...pick];
    for (const s of G.fleet) s.root.visible = G.ships.includes(s);
  } else { G.ships = field.includes(G.ship) ? field : [G.ship, ...field]; for (const s of G.fleet) s.root.visible = G.ships.includes(s); }
  G.ship.player = true;
  G.ship.assist = G.assistOn ? 1 : 0;
  G.ship.addEngineLight();
}

function gridSlot(k) {
  const row = Math.floor(k / 2), col = k % 2;
  return { s: -CONFIG.gridOffset - row * 16 - col * 7, x: col ? 6 : -6 };
}

G.resetRace = () => resetRace();   // gancho de prueba
function resetRace() {
  G.slow = null; G.spectOn = null;
  const { ship: player, track } = G;
  // parrilla según la carrera anterior (dic. 2026, Dear: «siempre están en la pole las mismas naves»): quien acabó delante
  // sale delante; sin carrera previa, sorteo. La pericia de cada IA ya no va atada a su casilla: el mismo abanico de
  // valores se reparte al azar en cada carrera, para que la pole no garantice repetir victoria.
  const prev = G.lastResult, rank = (sh) => { const i = prev ? prev.indexOf(sh.name) : -1; return i < 0 ? 1000 + Math.random() : i; };
  const rivals = G.ships.filter((s) => s !== player).map((sh) => [sh, rank(sh)]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
  const slots = [...Array(G.ships.length).keys()].filter((k) => k !== CONFIG.playerSlot);
  const forma = [...slots]; for (let i = forma.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [forma[i], forma[j]] = [forma[j], forma[i]]; }
  const formaDe = new Map(rivals.map((sh, i) => [sh, forma[i]]));
  const order = [];
  rivals.forEach((sh, i) => order.push([sh, slots[i]]));
  order.push([player, Math.min(CONFIG.playerSlot, G.ships.length - 1)]);
  G.ai.clear();
  for (const [sh, slot] of order) {
    const g = gridSlot(slot);
    // salvaguarda: toda nave sale de la pista principal del circuito actual, aunque la carrera anterior acabase en un desvío
    sh.branch = null; if (sh.track !== track) { sh.track = track; sh.frame = track.frame(); }
    sh.reset(g.s, g.x);
    sh.trails.reset();
    sh.race = { lap: 1, halfway: false, prevS: sh.s, finished: false, finishTime: null, lapStart: 0, progress: 0, slot, hits: 0, kills: 0 };
    if (sh !== player) {
      const D = diff();
      const skill = D.skillTop - formaDe.get(sh) * D.skillStep * 7 / Math.max(1, G.ships.length - 1);   // mismo abanico con 8 o 12 naves
      const ai = new AIDriver(sh, track, { skill, bias: (Math.random() - 0.5) * 3, aggression: 0.3 + Math.random() * 0.6 });
      ai.mistakes = D.mistakes; ai.pace = D.pace ?? 1;
      sh.fallRisk = 0.04 * D.mistakes;             // saltos con caída: probabilidad de despegar torcida
      ai.pickups = G.pickups;
      G.ai.set(sh, ai);
    }
  }
  G.pickups?.reset();
  G.circuitFx?.reset?.();
  G.fx.engine?.reset();
  G.missiles?.reset();
  G.chase.snap(player);
  G.intro = new EagleFlight(camera, track, player, G.chase, G.introKeys, G.introGround);
  if (G.world) {   // la cámara de la intro no debe atravesar montes: se comprueba la trayectoria contra el escenario (una vez por circuito)
    const c = G.liftCache;
    if (c && c.world === G.world && c.duration === G.intro.duration) G.intro.lift = c.lift;
    else {
      const solid = []; G.world.updateMatrixWorld(true);
      G.world.traverse((m) => { if (m.isMesh && m.visible && !m.isInstancedMesh && m.material.isMeshStandardMaterial && !m.material.transparent && !/^S6 \|/.test(m.material.name || '') && !m.material.userData.track && m.geometry.attributes.position && m.geometry.attributes.position.count > 200) solid.push(m); });   // solo sólidos del escenario: ni capas de atmósfera (ShaderMaterial) ni la pista del modelo original
      const t0 = performance.now(), w = G.intro.avoidTerrain(solid);
      if (CONFIG.debug || w > 0) console.info(`[SRS] intro: cámara elevada hasta ${w.toFixed(0)} m para no atravesar el terreno (${Math.round(performance.now() - t0)} ms)`);
      G.liftCache = { world: G.world, duration: G.intro.duration, lift: G.intro.lift, worst: w, info: G.intro.liftInfo };
    }
  }
  G.race = {
    laps: CONFIG.laps, lapTime: 0, total: 0, best: Infinity, times: [],
    sector: 1, sectorIdx: 0, bestSplits: {}, wrongWay: false, countdown: 0, lastCount: null,
    pos: order.length, finishedAt: 0, resultsTimer: 0,
  };
  G.playerAI = null;
  updateStandings();
}

// ── Flujo de estados ──
const $ = (id) => document.getElementById(id);

// ── Cabecera SARUS: RACE · HANGAR · SOLAR MAP · TRAINING · SETTINGS ──
let started = false;
function ensureStarted() {
  if (started) return;
  started = true;
  audio.start();
  if (IS_TOUCH) {   // pantalla completa + horizontal cuando el navegador lo permite
    const el = document.documentElement;
    const fs = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
    Promise.resolve(fs).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  }
}

function hideLayers() {
  for (const id of ['select', 'map', 'pause', 'results', 'settings', 'ctlPanel', 'atlas']) $(id).hidden = true;
  $('title').classList.add('gone');
  G.paused = false;
  if (G.map) G.map.controls.enabled = false;
  restoreLook();
}

function showMenu() {
  if (G.cup?.over) { G.cup = null; try { sessionStorage.removeItem(RESUME_KEY); } catch (e) { /* */ } }
  if (G.training) stopTraining();
  hideLayers();
  G.state = 'menu';
  audio.setEngines(false);
  document.body.classList.remove('cine');
  G.hud?.show(false);
  for (const sh of G.fleet || []) { sh.out = false; sh.dead = 0; }
  setView(scene, camera);
  $('title').classList.remove('gone');
  startBtn.hidden = true; prog.parentElement.hidden = true;
  $('menu').hidden = false;
  if (cab?.estado === 'carga') {                          // primera vez: la apertura; el menú entra cuando la escena está lista
    let vista = false; const q = new URLSearchParams(location.search); try { vista = sessionStorage.getItem('sarus-apertura') === '1' && !q.has('intro'); sessionStorage.setItem('sarus-apertura', '1'); } catch (e) { /* sin almacenamiento */ }
    $('menu').hidden = true; $('cabHint').hidden = vista;
    cab.listo({ vega: G.fleet.find((s) => s.name === 'VEGA')?.model, corta: vista, alMenu: () => { $('menu').hidden = false; $('cabHint').hidden = true; if (G.state === 'menu' && !IS_TOUCH) document.querySelector('.mbtn.primary')?.focus({ preventScroll: true }); } });
  }
  const c = lastUnlocked();
  $('menuRaceSub').textContent = G.resume ? `${tr('Continuar', 'Continue')} · ${circuitById(G.resume.pick).name}` : `${c.num} · ${c.name}`;
  // se cuentan fases (circuitos), no nodos del mapa: Marte, Júpiter y Saturno tienen dos
  const open = CIRCUITS.filter((x) => G.unlocked.has(x.id)).length;
  $('menuMapSub').textContent = `${open} / ${CIRCUITS.length} ${tr('fases abiertas', 'phases open')}`;
  if (!IS_TOUCH) document.querySelector('.mbtn.primary')?.focus();
  $('menuAtlasSub').textContent = `${CIRCUITS.filter((x) => G.done.has(x.id)).length} / ${CIRCUITS.length} ${tr('lugares anotados', 'places logged')}`;
}

function menuAction(k) {
  ensureStarted();
  audio.music();
  audio.beep(k === 'race');
  if (k === 'race' && G.resume) { resumeRace(); return; }
  if (k === 'race') {
    G.pick = lastUnlocked().id;
    if (!store.get('sarus-trained', false)) startTraining('race'); else goSelect();
  } else if (k === 'hangar') goSelect();
  else if (k === 'map') goMap();
  else if (k === 'training') startTraining('menu');
  else if (k === 'settings') openSettings();
  else if (k === 'atlas') openAtlas($('atlas'), { circuits: CIRCUITS, done: G.done, fleet: G.fleet.map((s) => ({ def: s.def, node: s.model })), beep: () => audio.beep(false), onClose: () => { if (!IS_TOUCH) document.querySelector('[data-menu="atlas"]')?.focus(); } });
}
document.querySelectorAll('[data-menu]').forEach((b) => b.addEventListener('click', () => menuAction(b.dataset.menu)));
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { audio.beep(false); if (b.dataset.go === 'map') goMap(); else showMenu(); }));
// Botones de resultados (Siguiente carrera, Repetir…): se activan al soltar en cualquier punto del botón. El «click» del
// navegador se pierde si entre pulsar y soltar el puntero se desplaza un poco o la pantalla se repinta (la clasificación
// se rehace cada 0,5 s y, con la escena cargada, un fotograma largo retrasa el soltar); con la captura del puntero, el
// soltar siempre llega al botón. El «click» nativo que venga detrás se descarta para no pulsar dos veces; el teclado
// (Intro o Espacio sobre el botón enfocado) sigue funcionando como siempre.
{
  let held = null, firedAt = 0;
  for (const b of document.querySelectorAll('#results .actions .btn')) {
    b.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; held = b; try { b.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ } });
    b.addEventListener('pointercancel', () => { held = null; });
    b.addEventListener('pointerup', (e) => {
      if (held !== b) return;
      held = null;
      const r = b.getBoundingClientRect(), m = 16;   // margen: un leve deslizamiento fuera del borde aún cuenta
      firedAt = performance.now();   // el «click» nativo que sigue se descarta siempre: aquí se decide si cuenta
      if (b.hidden || e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;   // soltar lejos = cancelar
      b.click();
    });
  }
  document.addEventListener('click', (e) => {
    if (e.isTrusted && performance.now() - firedAt < 700 && e.target.closest?.('#results .actions')) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
}
function begin() { if (G.state === 'menu' || G.state === 'title') menuAction('race'); }
startBtn.addEventListener('click', begin);

// ── Settings ──
function openSettings() {
  $('settings').hidden = false;
  const set = (k, on) => document.querySelector(`[data-set="${k}"]`)?.setAttribute('aria-pressed', String(on));
  set('music', audio.musicOn); set('sfx', audio.sfxOn); set('assist', !!G.assistOn);
  ctlUI.refreshHints();
  showVol();
}
// volumen de música y efectos por separado (se guardan en el navegador)
function showVol() {
  $('volMusic').value = Math.round(audio.musicVol * 100); $('volMusicN').textContent = $('volMusic').value + '%';
  $('volSfx').value = Math.round(audio.sfxVol * 100); $('volSfxN').textContent = $('volSfx').value + '%';
}
$('volMusic').addEventListener('input', (e) => { audio.setMusicVol(e.target.value / 100); if (audio.musicOn) audio.music(); showVol(); });
$('volSfx').addEventListener('input', (e) => { audio.setSfxVol(e.target.value / 100); showVol(); });
$('volSfx').addEventListener('change', () => audio.beep(false));   // muestra del nivel al soltar
const ctlUI = initControlsUI({ beep: () => audio.beep(false) });
ctlUI.refreshHints();
document.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.set, on = b.getAttribute('aria-pressed') !== 'true';
  if (k === 'music') { audio.setMusicOn(on); if (on) audio.music(); }
  if (k === 'sfx') audio.setSfxOn(on);
  if (k === 'assist') setAssist(on);
  b.setAttribute('aria-pressed', String(on));
  audio.beep(false);
}));
$('setBack').addEventListener('click', () => { $('settings').hidden = true; audio.beep(false); });
$('setReset').addEventListener('click', () => {
  if (!confirm(tr('¿Borrar el progreso del campeonato (circuitos abiertos, récords, entrenamiento)?', 'Erase championship progress (open circuits, records, training)?'))) return;
  atlasReset(); housesReset(); for (const k of ['sarus-jaque', 'sarus-unlocked', 'sarus-done', 'sarus-best', 'sarus-trained', 'sarus-lineage']) { try { localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } }
  location.reload();
});

// ── Hangar ──
G.family = null;
// Hangar: si el navegador compila shaders en paralelo, se preparan las 24 naves de golpe sin bloquear;
// así pasar de una nave a otra no da tirones. (Sin esa extensión se compilan una a una al mostrarlas.)
function prewarmHangar() {
  if (G.hangarWarm || !renderer.extensions.has('KHR_parallel_shader_compile') || !renderer.compileAsync) return;
  G.hangarWarm = true;
  const sr = G.showroom, prev = [];
  sr.scene.traverse((o) => { if (!o.visible) { prev.push(o); o.visible = true; } });
  try { renderer.compileAsync(sr.scene, sr.camera).catch(() => {}); } catch (e) { /* sin compilación asíncrona */ }
  prev.forEach((o) => { o.visible = false; });
}

function goSelect() {
  if (G.cup?.over) { G.cup = null; try { sessionStorage.removeItem(RESUME_KEY); } catch (e) { /* */ } }
  if (G.training) stopTraining();
  hideLayers();
  G.state = 'select';
  audio.setEngines(false);
  document.body.classList.remove('cine');
  G.hud.show(false);
  $('select').hidden = false;
  if (!G.unlocked.has(G.pick)) G.pick = G.circuitId;
  for (const sh of G.fleet) { sh.out = false; sh.dead = 0; sh.hull = sh.maxHull; sh.setDamage(); sh.root.visible = true; }   // el hangar las muestra reparadas
  setView(G.showroom.scene, G.showroom.camera);
  prewarmHangar();
  renderFamilies();
  $('plateBox').hidden = true;
  showChoice(G.choice);
  if (!store.get('sarus-lineage', false)) showLineage();
}

function famList() { return G.fleet.map((s, i) => i).filter((i) => !G.family || G.fleet[i].def.family === G.family); }
function stepChoice(dir) {
  const L = famList(), p = L.indexOf(G.choice);
  showChoice(p < 0 ? L[0] : L[(p + dir + L.length) % L.length]);
  audio.beep(false);
}
function setFamily(f) {
  G.family = f;
  renderFamilies();
  const L = famList();
  if (!L.includes(G.choice)) showChoice(L[0]);
}
function renderFamilies() {
  const row = $('famRow');
  if (!row.children.length) {
    row.innerHTML = [`<button class="chip" type="button" data-fam="">${tr('Todas', 'All')}</button>`, ...FAMILIES.map((f) => `<button class="chip" type="button" data-fam="${f.id}" title="${f.sub}">${f.label}</button>`)].join('');
    row.querySelectorAll('[data-fam]').forEach((b) => b.addEventListener('click', () => { setFamily(b.dataset.fam || null); audio.beep(false); }));
  }
  row.querySelectorAll('[data-fam]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.fam || null) === G.family)));
}

// Canon de maquetación: cada frase es un bloque indivisible; si no cabe en la línea, pasa entera a la siguiente
// (nunca «Classified re- / programs»). bold = índice de la frase que va en negrita (o -1).
function phrases(el, parts, sep = ' · ', bold = -1) {
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  el.innerHTML = parts.filter(Boolean).map((t, i, a) => {
    const txt = esc(t) + (i < a.length - 1 ? `<span class="sep">${sep.trimEnd()}</span>` : '');
    return `<span class="ph">${i === bold ? `<b>${txt}</b>` : txt}</span>`;
  }).join(' ');
}
// Nombre de nave a la medida del panel: reduce el cuerpo hasta que la palabra entera quepa
function fitText(el, min = 20) {
  el.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth + 1 && fs > min) { fs -= 2; el.style.fontSize = fs + 'px'; }
}

function showChoice(i) {
  const n = G.fleet.length;
  G.choice = (i + n) % n;
  const sh = G.fleet[G.choice], d = sh.def;
  G.showroom.show(G.choice);
  renderCircuitChips();
  const L = famList();
  $('selNum').textContent = G.family ? String(L.indexOf(G.choice) + 1).padStart(2, '0') : d.num;
  $('selTot').textContent = String(G.family ? L.length : n).padStart(2, '0');
  $('selName').textContent = d.name;
  fitText($('selName'));
  phrases($('selHouseRow'), [d.house || d.name, d.model], ' · ', 0);
  phrases($('selClass'), (d.cls || '').split(/\s*\/\s*/), ' / ');
  phrases($('selOrigin'), [d.sector, d.origin], ' · ');
  $('selTag').textContent = d.doctrine || d.tag;
  $('selRec').hidden = !d.recommended;
  const pips = (el, v) => { el.innerHTML = [1, 2, 3, 4, 5].map((k) => `<i class="${k <= v ? 'on' : ''}"></i>`).join(''); };
  const t = traits(d);
  pips($('stV'), t.V); pips($('stA'), t.A); pips($('stM'), t.M); pips($('stH'), t.H);
  $('selLen').textContent = `${(sh.length / (CONFIG.shipScale || 1)).toFixed(1).replace('.', DEC)} m`;
  const lin = LINEAGES[d.lineage];
  $('selLore').innerHTML = `<span class="label">${lin ? lin.label : ''}</span><p>${d.lore || ''}</p><span class="label">${tr('En pista', 'On track')}</span><p>${d.tag}</p>`;
  setPlate(d);
}

// Lámina de archivo: el piloto de la escudería elegida (pilots/<nodo>-s.webp; la grande se pide solo al ampliar).
// Si el archivo no está (visor de un solo archivo), la lámina no se muestra.
const plateSrc = (d, small) => `pilots/${d.node.toLowerCase()}${small ? '-s' : ''}.webp`;
const plateAlt = (d) => `${tr('Piloto de', 'Pilot of')} ${d.house || d.name}`;

// Marco de archivo SARUS (art déco técnico): esquinas escalonadas, clave superior con el número de nodo,
// pistas de circuito bermellón que entran en la imagen, regla y abanico. Coordenadas en el viewBox 1728 × 1028
// (imagen en 64,64 · 1600 × 900). Lo fino (.pf-fine) y los textos (.pf-t) solo se ven si el marco es grande.
function plateDeco(d) {
  const W = 1728, Hh = 1028, cx = W / 2;
  const num = String((d.node.match(/_(\d+)$/) || [0, ''])[1]).padStart(2, '0');
  const corner = '<path class="pf-l" d="M24 240V64L64 24H240"/><path class="pf-a" d="M38 150V78L78 38H150"/>'
    + '<rect class="pf-f" x="21" y="252" width="6" height="6"/><rect class="pf-f" x="252" y="21" width="6" height="6"/>'
    + '<path class="pf-l pf-fine" d="M24 268V300M268 24H300"/>';
  const corners = [[1, 1, 0, 0], [-1, 1, W, 0], [1, -1, 0, Hh], [-1, -1, W, Hh]]
    .map(([sx, sy, tx, ty]) => `<g transform="translate(${tx} ${ty}) scale(${sx} ${sy})">${corner}</g>`).join('');
  // pistas: tres por la izquierda (bajan y entran en la imagen a 45°) y tres por abajo a la derecha
  let traces = '', nodes = '';
  [22, 34, 46].forEach((x, i) => {
    const y1 = 700 + i * 26, y2 = y1 + (64 - x);
    traces += `<path class="pf-a" d="M${x} ${330 + i * 22}V${y1}L64 ${y2}"/>`;
    nodes += `<circle class="pf-no" cx="${x}" cy="${330 + i * 22}" r="5"/><circle class="pf-n" cx="64" cy="${y2}" r="5"/>`;
  });
  [984, 996, 1008].forEach((y, i) => {
    const x0 = 960 - i * 46, xe = 1300 + i * 18, xd = xe + (y - 964);
    traces += `<path class="pf-a pf-fine" d="M${x0} ${y}H${xe}L${xd} 964"/>`;
    nodes += `<g class="pf-fine"><circle class="pf-no" cx="${x0}" cy="${y}" r="5"/><circle class="pf-n" cx="${xd}" cy="964" r="5"/></g>`;
  });
  let ticks = '';
  for (let k = 0; k <= 24; k++) { const x = 340 + k * 16, h = k % 6 ? 8 : 18; ticks += `M${x} ${1000 - h}V1000`; }
  let fan = '';
  for (let k = -4; k <= 4; k++) fan += `M${cx} 1018L${cx + k * 26} 972`;
  const ink = d.house || d.name;
  return `<svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-hidden="true">`
    + `<path class="pf-o" d="M56 8H${W - 56}L${W - 8} 56V${Hh - 56}L${W - 56} ${Hh - 8}H56L8 ${Hh - 56}V56Z"/>`
    + `<rect class="pf-i" x="64" y="64" width="1600" height="900"/>`
    + `<path class="pf-g pf-fine" d="M104 82H${W - 104}L${W - 82} 104V${Hh - 104}L${W - 104} ${Hh - 82}H104L82 ${Hh - 104}V104Z"/>`
    + corners
    + `<path class="pf-l pf-fine" d="${ticks}"/><path class="pf-l pf-fine" style="opacity:.55" d="${fan}"/>`
    + `<g class="pf-fine pf-bars"><rect class="pf-f" x="${W - 33}" y="${Hh / 2 - 46}" width="6" height="6"/><rect class="pf-f" x="${W - 33}" y="${Hh / 2 - 26}" width="6" height="6"/><rect class="pf-f" x="${W - 33}" y="${Hh / 2 - 6}" width="6" height="6"/></g>`
    + `<g class="pf-acc">${traces}${nodes}</g>`
    + `<path class="pf-k" d="M${cx - 210} 8H${cx + 210}L${cx + 176} 52H${cx - 176}Z"/>`
    + `<g class="pf-bars"><rect class="pf-f" x="${cx - 33}" y="21" width="6" height="18"/><rect class="pf-f" x="${cx - 3}" y="21" width="6" height="18"/><rect class="pf-f" x="${cx + 27}" y="21" width="6" height="18"/></g>`
    + `<text class="pf-t" x="${cx}" y="37" text-anchor="middle">N° ${num} · ${ink}</text>`
    + `<text class="pf-t pf-tv" transform="translate(${W - 26} ${Hh / 2}) rotate(90)" text-anchor="middle">SARUS · ${tr('ARCHIVO DE PILOTOS', 'PILOT ARCHIVE')} · N° ${num}</text>`
    + '</svg>';
}
function setPlate(d) {
  const b = $('selPlate'), img = $('selPlateImg');
  b.classList.remove('on'); b.hidden = false;
  $('selPlateHouse').textContent = d.house || d.name;
  $('selPlateDock').textContent = d.dock || '';
  img.alt = plateAlt(d);
  img.src = plateSrc(d, true);
  $('selPlateDeco').innerHTML = plateDeco(d);   // se reconstruye en cada cambio: así el marco se vuelve a encender
}
$('selPlateImg').addEventListener('load', () => $('selPlate').classList.add('on'));
$('selPlateImg').addEventListener('error', () => { $('selPlate').hidden = true; });
function openPlate() {
  const d = G.fleet[G.choice].def, lin = LINEAGES[d.lineage];
  $('plateBoxImg').src = plateSrc(d, false); $('plateBoxImg').alt = plateAlt(d);
  $('plateBoxDeco').innerHTML = plateDeco(d);
  $('plateBoxLin').textContent = lin ? lin.label : '';
  phrases($('plateBoxHouse'), [d.house || d.name, d.model], ' · ');
  $('plateBoxDock').textContent = d.dock || '';
  $('plateBox').hidden = false;
  audio.beep(false);
}
function closePlate() { $('plateBox').hidden = true; $('plateBoxImg').removeAttribute('src'); }
$('selPlate').addEventListener('click', openPlate);
$('plateBox').addEventListener('click', closePlate);
$('selHouses').addEventListener('click', () => { audio.beep(false); showLineage(); });
$('selPrev').addEventListener('click', () => stepChoice(-1));
$('selNext').addEventListener('click', () => stepChoice(1));
$('selGo').addEventListener('click', () => confirmChoice());
$('selMenu').addEventListener('click', () => { audio.beep(false); showMenu(); });
$('selMap').addEventListener('click', () => { audio.beep(false); goMap(); });
$('selMore').addEventListener('click', () => {
  const open = $('selLore').hidden;
  $('selLore').hidden = !open; $('selMore').setAttribute('aria-expanded', String(open));
  $('select').classList.toggle('lore-open', open);   // en vertical, el texto ampliado ocupa el sitio de la lámina
  audio.beep(false);
});
{
  let x0 = null;
  $('select').addEventListener('pointerdown', (e) => { if (!e.target.closest('button, .sel-panel, .lineage, .platebox')) x0 = e.clientX; });
  $('select').addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) stepChoice(dx < 0 ? 1 : -1);
  });
}

// Ficha general de escuderías (primera visita al hangar, y después desde el botón «Escuderías»):
// los cuatro linajes corporativos, con la lámina del piloto de cada casa. Pulsar una lámina lleva a su nave.
function showLineage() {
  const el = $('lineage');
  const tiles = (k) => G.fleet.map((s, i) => [s.def, i]).filter(([d]) => d.lineage === k)
    .map(([d, i]) => `<button class="lin-tile" type="button" data-ship="${i}" title="${d.house} · ${d.model}"><span class="pframe"><img src="${plateSrc(d, true)}" alt="${plateAlt(d)}" width="640" height="360" loading="lazy" decoding="async"><span class="pf-deco">${plateDeco(d)}</span></span><span>${d.house}</span></button>`).join('');
  el.innerHTML = `<div class="lin-head"><img src="pilots/houses.webp" alt="" width="1200" height="400"><div><span class="label">${tr('SARUS · Escuderías', 'SARUS · Racing houses')}</span><h3>${MOTTO}</h3></div></div>`
    + `<dl>${Object.entries(LINEAGES).map(([k, l]) => `<div><dt>${l.label}</dt><dd>${l.text}<div class="lin-tiles">${tiles(k)}</div></dd></div>`).join('')}</dl>`
    + `<div class="lin-ok"><button class="btn primary" type="button" id="linOk">${tr('Entrar al hangar', 'Enter hangar')}</button></div>`;
  el.hidden = false; el.scrollTop = 0;
  const close = () => { el.hidden = true; el.innerHTML = ''; store.set('sarus-lineage', true); audio.beep(false); };
  $('linOk').addEventListener('click', close);
  el.querySelectorAll('.lin-tile').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.ship;
    close();
    if (G.family && G.fleet[i].def.family !== G.family) setFamily(null);
    showChoice(i);
  }));
}
// sin archivos de láminas (visor de un solo archivo): la ficha queda solo con texto
$('lineage').addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);

function renderCircuitChips() {
  const c = circuitById(G.pick);
  const el = $('selCirc');
  if (el) el.textContent = `${c.num} · ${c.name} · ${c.mapNode.system}`;
}
function pickCircuit(id) {
  const c = circuitById(id);
  if (!G.unlocked.has(c.id)) {
    // atajo de prototipo: tres toques seguidos en un circuito bloqueado lo abren
    const now = performance.now();
    G.lockTaps = G.lockTaps && G.lockTaps.id === c.id && now - G.lockTaps.t < 1500 ? { id: c.id, n: G.lockTaps.n + 1, t: now } : { id: c.id, n: 1, t: now };
    if (G.lockTaps.n >= 3) { unlock(c.id); G.lockTaps = null; }
    else { audio.beep(false); return false; }
  }
  G.pick = c.id;
  renderCircuitChips();
  audio.beep(false);
  return true;
}

// ── Solar Map ──
function nodeStatus(nd) {
  if (nd.soon) return 'soon';
  if (nd.circuits.length && nd.circuits.every((id) => G.done.has(id))) return 'done';
  if (nd.circuits.some((id) => G.unlocked.has(id))) return 'active';
  return 'locked';
}
const STATUS_TXT = { done: tr('COMPLETADO', 'COMPLETED'), active: tr('ACTIVO', 'ACTIVE'), locked: tr('BLOQUEADO', 'LOCKED'), soon: tr('EN CONSTRUCCIÓN', 'IN CONSTRUCTION') };
let savedLook = null;
function mapLook() {
  if (savedLook) return;
  const u = grade.uniforms;
  savedLook = { sat: u.uSat.value, tint: u.uTint.value.clone(), vig: u.uVignette.value, grain: u.uGrain.value, con: u.uContrast.value, red: u.uRedKeep.value,
    exp: renderer.toneMappingExposure, bs: bloom.strength, br: bloom.radius, bt: bloom.threshold };
  u.uSat.value = 1; u.uTint.value.set(1, 1, 1); u.uVignette.value = 0.5; u.uGrain.value = 0.03; u.uContrast.value = 0.12; u.uRedKeep.value = 1;
  u.uAberr.value = 0; u.uBlur.value = 0;
  renderer.toneMappingExposure = 1.0; bloom.strength = 0.7; bloom.radius = 0.55; bloom.threshold = 0.72;
}
function restoreLook() {
  if (!savedLook) return;
  const u = grade.uniforms, L = savedLook;
  u.uSat.value = L.sat; u.uTint.value.copy(L.tint); u.uVignette.value = L.vig; u.uGrain.value = L.grain; u.uContrast.value = L.con; u.uRedKeep.value = L.red;
  renderer.toneMappingExposure = L.exp; bloom.strength = L.bs; bloom.radius = L.br; bloom.threshold = L.bt;
  savedLook = null;
}

function goMap() {
  if (G.cup?.over) { G.cup = null; try { sessionStorage.removeItem(RESUME_KEY); } catch (e) { /* */ } }
  if (G.training) stopTraining();
  hideLayers();
  G.state = 'map';
  audio.setEngines(false);
  document.body.classList.remove('cine');
  G.hud?.show(false);
  if (!G.map) {
    G.map = new SolarMap(canvas, LITE);
    const box = $('mapLabels');
    for (const nd of G.map.nodes) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mnode';
      b.innerHTML = `<i></i><b>${String(nd.n).padStart(2, '0')}</b><span>${nd.label}</span>`;
      b.addEventListener('click', (e) => { e.stopPropagation(); selectNode(nd); });
      box.appendChild(b); nd.el = b;
    }
  }
  const st = G.map.nodes.map((nd) => ({ status: nodeStatus(nd) }));
  G.map.setState(st);
  G.map.nodes.forEach((nd, i) => { nd.el.className = `mnode ${st[i].status}`; });
  const done = CIRCUITS.filter((x) => G.done.has(x.id)).length;
  $('mapProg').textContent = `${tr('Ruta del campeonato', 'Championship route')} · ${done} / ${CIRCUITS.length} ${tr('fases completadas', 'phases completed')}`;
  G.map.controls.enabled = true;
  $('map').hidden = false;
  mapLook();
  setView(G.map.scene, G.map.camera);
  // abre la ficha del circuito elegido (o el siguiente de la ruta)
  const cur = G.map.nodes.find((nd) => nd.circuits.includes(G.pick)) || G.map.nodes[0];
  G.map.overview(innerWidth / innerHeight);
  $('mapCard').hidden = true; mapShift();
  setTimeout(() => { if (G.state === 'map' && $('mapCard').hidden) selectNode(cur, G.pick); }, 900);
}

// desnivel del trazado (cota máxima − mínima del tablero), para el pie de la vista previa
function shapeDrop(id) { const e = shapeFor(id).e; let lo = Infinity, hi = -Infinity; for (let i = 1; i < e.length; i += 3) { if (e[i] < lo) lo = e[i]; if (e[i] > hi) hi = e[i]; } return Math.round(hi - lo); }
function selectNode(nd, circId) {
  G.map.focus(nd);
  G.map.nodes.forEach((n) => n.el.classList.toggle('sel', n === nd));
  const status = nodeStatus(nd);
  const ids = nd.circuits;
  const id = circId && ids.includes(circId) ? circId : ids.find((x) => G.unlocked.has(x) && !G.done.has(x)) || ids[0];
  const c = id ? circuitById(id) : null;
  const L = c?.lore || {};
  const cs = c ? (G.done.has(c.id) ? 'done' : G.unlocked.has(c.id) ? 'active' : 'locked') : status;
  const lenM = c && (G.lens[c.id] || shapeFor(c.id)?.len), len = lenM ? `${(lenM / 1000).toFixed(2).replace('.', DEC)} KM` : '—';
  const best = c && G.best[c.id] ? fmt(G.best[c.id]) : '—';
  const diffPips = L.diff ? '●'.repeat(L.diff) + '○'.repeat(5 - L.diff) : '—';
  const prev = c ? CIRCUITS[CIRCUITS.indexOf(c) - 1] : null;
  const card = $('mapCard');
  card.innerHTML = `
    <button class="mc-close" type="button" aria-label="${tr('Cerrar', 'Close')}">×</button>
    <div class="mc-num"><span class="num">${c ? c.num : String(nd.n).padStart(2, '0')} / ${String(CIRCUITS.length).padStart(2, "0")}</span><span class="st ${cs}">${STATUS_TXT[cs]}</span></div>
    <h2>${c ? c.name : nd.title}</h2>
    <span class="mc-loc">${nd.system} · ${nd.place}</span>
    ${ids.length > 1 ? `<div class="mc-tabs">${ids.map((x) => { const k = circuitById(x); return `<button class="chip" type="button" data-tab="${x}" aria-pressed="${x === id}">${k.num} ${k.name}</button>`; }).join('')}</div>` : ''}
    ${c && shapeFor(c.id) ? `<figure class="mc-track"><canvas id="mcTrack" role="img" aria-label="${tr('Trazado del circuito en tres dimensiones, girando', 'Circuit layout in three dimensions, rotating')}"></canvas><figcaption><span>${tr('Trazado', 'Layout')} · ${tr('desnivel', 'elevation')} ${shapeDrop(c.id)} M</span><span>${tr('arrastra para girar', 'drag to rotate')}</span></figcaption></figure>` : ''}
    <dl class="mc-data">
      <dt>${tr('Gravedad', 'Gravity')}</dt><dd>${L.gravity || nd.gravity || '—'}</dd>
      ${c ? `<dt>${tr('Superficie', 'Surface')}</dt><dd>${L.surface}</dd>
      <dt>${tr('Longitud', 'Length')}</dt><dd>${len}</dd>
      <dt>${tr('Vueltas', 'Laps')}</dt><dd>${CONFIG.laps}</dd>
      <dt>${tr('Dificultad', 'Difficulty')}</dt><dd>${diffPips}</dd>
      <dt>${tr('Récord local', 'Local record')}</dt><dd>${best}</dd>
      <dt>${tr('Reconstruido', 'Rebuilt')}</dt><dd>${L.year}</dd>` : ''}
    </dl>
    <div class="mc-arch"><span class="label">${tr('ADN de archivo', 'Archival DNA')}</span><p>${L.archive || nd.archive || ''}</p></div>
    ${c ? (cs === 'locked' ? `<p class="mc-note">${tr(`Termina ${prev.num} ${prev.name} para abrir este circuito.`, `Finish ${prev.num} ${prev.name} to unlock this circuit.`)}</p>` : '') : `<p class="mc-note">${tr('Próximamente: el cinturón de asteroides está en construcción.', 'Coming soon: the asteroid belt is under construction.')}</p>`}
    ${c ? `<div class="row"><button class="btn primary" type="button" id="mcGo" ${cs === 'locked' ? 'aria-disabled="true" style="opacity:.4"' : ''}>${tr('Correr', 'Race')} ▸</button></div>` : ''}`;
  card.hidden = false;
  mapShift();
  { const cv = card.querySelector('#mcTrack'); if (cv) G.trackPreview = new TrackPreview(cv, shapeFor(c.id)); }
  card.querySelector('.mc-close').addEventListener('click', () => { card.hidden = true; mapShift(); G.map.overview(innerWidth / innerHeight); G.map.nodes.forEach((n) => n.el.classList.remove('sel')); });
  card.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { audio.beep(false); selectNode(nd, b.dataset.tab); }));
  card.querySelector('#mcGo')?.addEventListener('click', () => {
    if (!pickCircuit(c.id)) return;
    audio.beep(true);
    goSelect();
  });
  audio.beep(false);
}
$('mapBack').addEventListener('click', () => { audio.beep(false); showMenu(); });
// la ficha tapa parte de la vista: el centro de la cámara se corre al espacio libre
function mapShift() {
  const card = $('mapCard');
  if (!G.map) return;
  if (card.hidden) { G.map.shiftX = G.map.shiftY = 0; return; }
  const r = card.getBoundingClientRect();
  if (innerWidth > innerHeight) { G.map.shiftX = (innerWidth - r.left) / 2 / innerWidth; G.map.shiftY = 0; }
  else { G.map.shiftX = 0; G.map.shiftY = (innerHeight - r.top) / 2 / innerHeight; }
}
addEventListener('resize', () => { if (G.state === 'map') mapShift(); });
$('mapAll').addEventListener('click', () => { audio.beep(false); $('mapCard').hidden = true; mapShift(); G.map.nodes.forEach((n) => n.el.classList.remove('sel')); G.map.overview(innerWidth / innerHeight); });
{
  // tocar un planeta en el mapa también lo selecciona
  let p0 = null;
  canvas.addEventListener('pointerdown', (e) => { p0 = G.state === 'map' ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointerup', (e) => {
    if (!p0 || G.state !== 'map') return;
    if (Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 6) return;
    const nd = G.map.pick(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (nd) selectNode(nd);
  });
}

// ── Training: tramo guiado en ARCADIA con PRIME-X ──
const trainEl = { box: $('train'), num: $('trNum'), title: $('trTitle'), text: $('trText'), hint: $('trHint') };
function startTraining(then) {
  if (G.training) stopTraining();
  hideLayers();
  G.trainThen = then;
  G.cup = null;
  const pi = Math.max(0, G.fleet.findIndex((s) => s.def.node === 'PRIMEX_5'));
  setPlayer(pi);
  G.ships = [G.ship];
  for (const s of G.fleet) s.root.visible = s === G.ship;
  const id = CIRCUITS[0].id;
  travel(id, () => {
    resetRace();
    audio.music(true, G.circuit?.music || 'perimeter');
    audio.setEngines(true);
    document.body.classList.remove('cine');
    G.state = 'countdown';
    G.race.countdown = 2.4;
    G.hud.show(true);
    G.chase.snap(G.ship);
    G.training = new Training({ G, el: trainEl, touch: IS_TOUCH });
    G.training.start(null);
  }, G.circuitId !== id, tr('Entrenamiento · prueba de piloto', 'Training · Pilot test'));
}
// el objetivo de la prueba de tiro: una nave que entra en pista justo delante (sin disparar)
G.trainAddTarget = () => {
  const tg = G.fleet.find((s) => s.def.node === 'UBIK_15') || G.fleet.find((s) => s !== G.ship);
  if (!G.ships.includes(tg)) {
    G.ships.push(tg);
    tg.race = { lap: 1, halfway: false, prevS: tg.s, finished: false, finishTime: null, lapStart: 0, progress: 0, slot: 1, hits: 0, kills: 0 };
    const ai = new AIDriver(tg, G.track, { skill: 0.7 });
    ai.cruise = 0.55;
    G.ai.set(tg, ai);
  }
  tg.root.visible = true;
  return tg;
};
function stopTraining() {
  G.training?.stop();
  G.training = null;
  G.ai.clear();
  setPlayer(G.choice);
}
function endTraining() {
  store.set('sarus-trained', true);
  const then = G.trainThen;
  stopTraining();
  resetRace();
  if (then === 'race') goSelect(); else showMenu();
}
$('trSkip').addEventListener('click', () => { audio.beep(false); endTraining(); });

// Cambio de circuito con cortinilla (la reconstrucción tarda un par de segundos)
function travel(id, then, rebuild = true, label) {
  const c = circuitById(id);
  $('travelLbl').textContent = label || `${tr('Rumbo a', 'Heading to')} ${c.num} · ${c.mapNode.system}`;
  $('travelName').textContent = c.name;
  $('travelSub').textContent = c.blurb;
  $('travel').hidden = false;
  G.state = 'travel';
  G.hud.show(false);
  audio.setEngines(false);                 // el hilo se bloquea al construir: que no quede un zumbido colgado
  setTimeout(async () => {
    try {
      if (rebuild) buildCircuit(c);
      await warmup();
      then();
      tick(0.0001);          // primer plano de la intro ya pintado bajo la cortinilla: no se cuela la cámara de parrilla
      requestAnimationFrame(() => { $('travel').hidden = true; });
    } catch (e) {
      // si la construcción falla (memoria del móvil, contexto WebGL perdido) no se queda colgado: recarga y sigue en esta carrera
      console.error('[SRS] travel', e);
      reloadAndResume(id);
    }
  }, 60);
}

// ── Reanudar tras recargar la página (móvil: la GPU se queda sin memoria tras varias carreras) ──
const RESUME_KEY = 'srs-resume';
const RELOAD_EVERY = 4;          // ligera: una recarga limpia cada 4 circuitos construidos, en la cortinilla
function saveResume(pick) {
  const cup = G.cup ? { round: G.cup.round, results: G.cup.results.map((m) => (m ? [...m] : null)), out: [...G.cup.out] } : null;
  try { sessionStorage.setItem(RESUME_KEY, JSON.stringify({ pick, choice: Math.max(0, G.fleet.indexOf(G.ship)), cup, t: Date.now() })); } catch (e) { /* sin almacenamiento */ }
}
function reloadAndResume(pick) {
  if (G.reloading) return; G.reloading = true;
  saveResume(pick);
  $('travelLbl').textContent = tr('Preparando la siguiente carrera…', 'Preparing the next race…');
  $('travel').hidden = false;
  setTimeout(() => location.reload(), 250);
}
G.resume = (() => { try { const r = JSON.parse(sessionStorage.getItem(RESUME_KEY) || 'null'); return r && Date.now() - r.t < 6 * 3600e3 ? r : null; } catch (e) { return null; } })();
function resumeRace() {
  const r = G.resume; G.resume = null;
  try { sessionStorage.removeItem(RESUME_KEY); } catch (e) { /* */ }
  G.cup = r.cup ? { round: r.cup.round, results: r.cup.results.map((e) => (e ? new Map(e) : null)), out: new Set(r.cup.out) } : null;
  G.choice = Math.min(r.choice, G.fleet.length - 1);
  hideLayers();
  setView(scene, camera);
  G.pick = r.pick;
  setPlayer(G.choice);
  travel(r.pick, startIntro, true);
}
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  console.warn('[SRS] contexto WebGL perdido');
  const racing = ['travel', 'intro', 'countdown', 'race', 'finished'].includes(G.state);
  if (racing) reloadAndResume(G.state === 'travel' ? G.pick : G.circuitId);
  else setTimeout(() => location.reload(), 250);
});

// Calentamiento tras la cortinilla: compila todos los shaders y sube a la GPU geometría y texturas
// de todo el circuito (un fotograma sin recorte de frustum). Así la intro y la carrera no se atascan
// la primera vez que la cámara descubre una zona, una explosión o una nave tocada.
async function warmup() {
  const t0 = performance.now();
  if (!G.flyers && G.track && G.ships.length) G.flyers = new Flyers(scene, G.track, G.ships, G.circuitId === 'olympus' ? 8 : 6);
  resetRace();
  const culled = [], hidden = [];
  scene.traverse((o) => {
    if (o.frustumCulled && (o.isMesh || o.isPoints || o.isSprite || o.isLine)) { culled.push(o); o.frustumCulled = false; }
  });
  // las piezas en reserva (destellos de explosión) también, aunque estén ocultas
  G.missiles?.flashPool?.forEach((s) => { hidden.push(s); s.visible = true; });
  // y las mallas LOD de las naves (se encienden en carrera al alejarse: sin esto, tirón la primera vez)
  for (const sh of G.ships) if (sh.lodMesh && !sh.lodMesh.visible) { hidden.push(sh.lodMesh); sh.lodMesh.visible = true; }
  setView(scene, camera);
  // compilación en paralelo si el navegador lo permite (KHR_parallel_shader_compile): la cortinilla no se congela
  try { if (renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile')) await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { console.warn('warmup async', e); }
  // para la compilación, además, todo lo que esté oculto en la escena (efectos que aparecen a mitad de carrera: su
  // shader se compilaba la primera vez que se veían, con un tirón) y el material de «solo sombra» de los rivales
  G.ship?.syncLights();   // el foco frontal, si el circuito lo lleva, antes de compilar
  const veiled = []; scene.traverse((o) => { if (!o.visible && (o.isMesh || o.isPoints || o.isSprite || o.isLine || o.isGroup || o.type === 'Object3D')) { veiled.push(o); o.visible = true; } });
  const px = G.ships.find((q) => q !== G.ship && q.lodMesh), pxMat = px && px.lodMesh.material; if (px) { px.lodMesh.material = SHADOW_ONLY; px.lodMesh.visible = true; }
  // se compila DIBUJANDO un fotograma por el compositor: los programas dependen del destino de dibujo (espacio de color,
  // mapeo de tonos), así que renderer.compile() contra la pantalla no sirve para lo que luego se pinta en el compositor
  try { renderer.compile(scene, camera); composer.render(0.001); } catch (e) { console.warn('warmup', e); }
  veiled.forEach((o) => { o.visible = false; });
  if (px) { px.lodMesh.material = pxMat; px.lodMesh.visible = px.far || !!px.shadowProxy; }
  culled.forEach((o) => { o.frustumCulled = true; });
  hidden.forEach((o) => { o.visible = false; });
  G.warmMs = performance.now() - t0;
}

function confirmChoice() {
  if (G.state !== 'select') return;
  $('select').hidden = true;
  setView(scene, camera);
  setPlayer(G.choice);
  audio.beep(true);
  // el primer circuito de la ruta abre el campeonato; cualquier otro elegido suelto es una carrera independiente
  G.cup = G.pick === CIRCUITS[0].id ? { round: 0, results: [], out: new Set() } : null;
  setPlayer(G.choice);
  travel(G.pick, startIntro, G.pick !== G.circuitId);
}

function goNext() {
  const nx = nextCircuit();
  if (G.state !== 'finished' || !nx || !G.unlocked.has(nx.id)) return;
  $('results').hidden = true;
  if (G.cup) {
    for (const sh of cutPreview()) G.cup.out.add(sh.name);
    G.cup.round++;
    setPlayer(G.fleet.indexOf(G.ship));
  }
  G.pick = nx.id;
  audio.beep(true);
  if (LITE && (G.builds || 0) >= RELOAD_EVERY) { reloadAndResume(nx.id); return; }
  travel(nx.id, startIntro);
}

function startIntro() {
  audio.music(true, G.circuit?.music || 'perimeter');   // la intro del tema abre cada fase (Marte: Obsidian Pursuit)
  audio.setEngines(true);
  resetRace();
  G.fogBase = scene.fog.density;
  G.state = 'intro';
  document.body.classList.add('cine');
  G.hud.show(false);
  if (G.fx.rockets.enabled !== false) G.fx.rockets.launch(G.circuit?.city === 'luna' ? 1 : 0, G.circuit?.city === 'luna' ? 0 : 1.4);        // un cohete despega junto al monolito del primer plano (en la base minera, al fondo de la avenida de depósitos)
  G.fx.rockets.timer = 40;
  audio.arrival();
  audio.ambience(true);                    // cama de ambiente bajo el tema durante la intro
}

function endIntro() {
  if (G.fogBase != null) { scene.fog.density = G.fogBase; G.fogBase = null; }
  document.body.classList.remove('cine');
  G.hud.card('', '');
  G.state = 'countdown';
  G.race.countdown = 3.6;
  G.hud.show(true);
  G.chase.snap(G.ship);
  audio.ambience(false); audio.countdown(G.race.countdown - 0.6);   // subida tenue hasta el GO
  if (G.circuit?.warn) { G.hud.banner(G.circuit.warn[0], G.circuit.warn[1], false, 4.2); audio.chime(true); }   // CALORIS: aviso de dificultad
}

function introCards() {
  const c = G.circuit;
  const nCut = G.cup ? cutsAfter(G.cup.round) : 0;
  const round = G.cup ? `${tr('Campeonato SARUS · carrera', 'SARUS Championship · race')} ${G.cup.round + 1}/${CIRCUITS.length} · ${alive().length} ${tr('en liza', 'still in')}${nCut ? ` · ${tr('corte', 'cut')} ${nCut}` : ''}` : c.cards[0];
  return [
    [0.9, 4.6, round, c.cards[1]],
    [6.6, 10.4, `${c.sub} · ${G.ships.length} ${tr('naves', 'ships')} · ${CONFIG.laps} ${tr('vueltas', 'laps')}`, `${(G.track.length / 1000).toFixed(2).replace('.', DEC)} KM`],
    [12.6, 16.4, `${tr('Piloto · sale', 'Pilot · starts')} ${ord(CONFIG.playerSlot + 1)}`, G.ship.name],
    ...(atlasLine(G.circuitId) ? [[17.4, 21.4, atlasLine(G.circuitId)[1], atlasLine(G.circuitId)[0].toUpperCase()]] : []),
  ];
}

function updateIntro(dt) {
  const t = G.intro.update(dt);
  // intro desde muy alto (OLYMPUS): la bruma es de las capas bajas; arriba el aire marciano es fino y se ve lejos
  if (G.circuit?.introHigh && G.fogBase != null) scene.fog.density = G.fogBase / (1 + Math.max(0, camera.position.y - 300) / G.circuit.introHigh);
  let shown = false;
  for (const [a, b, small, big] of introCards()) {
    if (t >= a && t < b) {
      if (G.hud.el.cardBig.textContent !== big || !G.hud.el.card.classList.contains('show')) G.hud.card(small, big);
      shown = true;
    }
  }
  if (!shown && G.hud.el.card.classList.contains('show')) G.hud.card('', '');
  if (G.intro.done) endIntro();
}

// ── Vueltas y clasificación (todas las naves) ──
function lapTrack(sh) {
  const r = sh.race, L = G.track.length, s = sh.s, ps = r.prevS, T = G.race.total;
  if (sh.out) { r.prevS = s; r.progress = -1e7 + sh.outAt; return false; }   // eliminadas: al fondo, por orden de caída
  if (s > L * 0.45 && s < L * 0.55) r.halfway = true;
  let crossed = false;
  if (ps > L - 150 && s < 150 && r.halfway) {
    crossed = true;
    r.halfway = false;
    if (!r.finished) {
      if (r.lap >= G.race.laps) { r.finished = true; r.finishTime = T; }
      else r.lap++;
    }
  }
  r.prevS = s;
  r.progress = r.finished ? G.race.laps * L + 1e6 - r.finishTime : (r.lap - 1) * L + (s > L * 0.5 && !r.halfway ? s - L : s);
  return crossed;
}

function updateStandings() {
  G.order = [...G.ships].sort((a, b) => b.race.progress - a.race.progress);
  const prev = G.race.pos;
  G.race.pos = G.order.indexOf(G.ship) + 1;
  if (G.state === 'race' && prev && G.race.pos !== prev && !G.ship.out && G.race.total > 3) audio.overtake(G.race.pos < prev);   // adelantamiento
}

function updateRace(dt) {
  const { ship, race, track, hud } = G;
  const inp = input.state;

  if (G.state === 'countdown') {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown - 0.6);
    if (n !== race.lastCount && n <= 3) {
      race.lastCount = n;
      if (n > 0) { hud.count(String(n)); audio.beep(false); }
      else { hud.count('GO'); audio.beep(true); audio.go(); }
    }
    if (race.countdown < 0.9 && race.countdown > 0.6 && inp.throttle) race.perfect = true;
    if (race.countdown <= 0.6) {
      G.state = 'race'; G.lodGrace = 5;   // bloqueo de versión: 5 s más tras la salida
      if (race.perfect) { ship.boostKick = 1.4; hud.banner(tr('Salida perfecta', 'Perfect start'), '', false, 1.4, true); }
      // los rivales también tienen reflejos (unos mejores que otros)
      for (const [sh, ai] of G.ai) if (Math.random() < ai.skill - 0.5) sh.boostKick = 0.6 + Math.random() * 0.6;
    }
  }
  const locked = G.state === 'countdown';
  const running = G.state === 'race' || G.state === 'finished';
  if (running) race.total += dt;

  // rebufo: pegado detrás de otra nave → más punta y aceleración (para todos)
  const DR = CONFIG.draft;
  for (const sh of G.ships) {
    let tgt = 0;
    if (running && sh.dead <= 0 && !sh.fall && sh.v > 40) for (const o of G.ships) {
      if (o === sh || o.dead > 0 || o.fall) continue;
      const d = track.delta(sh.s, o.s);
      if (d > DR.min && d < DR.max && Math.abs(o.x - sh.x) < DR.lateral) { tgt = Math.max(tgt, 1 - (d - DR.min) / (DR.max - DR.min) * 0.5); }
    }
    sh.draft += (tgt - sh.draft) * Math.min(1, dt * (tgt > sh.draft ? 1.6 : 3));
  }

  // física de todas las naves
  for (const sh of G.ships) {
    let i;
    if (sh === ship) i = G.playerAI ? G.playerAI.update(dt, G.ships) : inp;
    else {
      const ai = G.ai.get(sh);
      const D = diff();
      // corrección solo con huecos grandes (> ~150 m): en los duelos cercanos no actúa
      const gap = ship.race.progress - sh.race.progress;
      const eff = Math.sign(gap) * Math.max(0, Math.abs(gap) - (gap < 0 ? D.rubberGap ?? 150 : 150));
      const rubber = sh.race.finished ? 0 : THREE.MathUtils.clamp(eff / 1100, -D.rubberDown, D.rubberUp);
      if (sh.race.finished) ai.cruise = 0.72;
      i = ai.update(dt, G.ships, rubber);
    }
    sh.update(dt, i, locked);
    if (sh === ship && sh.landEvent) { G.chase.addShake(sh.landEvent); sh.landEvent = 0; }
    // aviso de desvío (ÍO): una vez por vuelta, a ~450 m, con el lado en pantalla
    if (sh === ship && !ship.branch && G.track.branches?.length) for (const b of G.track.branches) {
      const d = G.track.delta(ship.s, b.sA), key = `${b.id}:${Math.floor(ship.distance / G.track.length)}`;
      if (d > 300 && d < 480 && G._forkHint !== key) {
        G._forkHint = key; const Fh = G.track.frame(); G.track.sample(b.sA, Fh);
        const camR = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), right = Math.sign(Fh.right.dot(camR)) * b.side > 0;
        const name = b.id === 'viaduct' ? tr('Desvío A · Viaducto sin red', 'Shortcut A · No-rail viaduct') : tr('Desvío B · Salto', 'Shortcut B · Jump');
        hud.banner(name, right ? tr('Carril derecho →', 'Right lane →') : tr('← Carril izquierdo', '← Left lane'), false, 2.2, true);
      }
    }
    if (sh.fallEvent === 'rock') {                       // CERES: contra la roca en un salto → explosión y eliminada
      const p = sh.crashPos || sh.root.position, d = p.distanceTo(camera.position);
      for (let k = 0; k < 4; k++) G.missiles.explode(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 2.5, (Math.random() - 0.5) * 5)), true);
      if (d < 700) audio.boom(Math.max(0.3, 1 - d / 700) * 1.4);
      if (sh === ship) { hud.banner(tr('Eliminado', 'Eliminated'), tr('Contra la roca', 'Into the rock'), true, 3.2); G.chase.addShake(1.4); }
      else if (G.track.delta(ship.s, sh.s) < 900) hud.banner(`${sh.name} ${tr('eliminada', 'eliminated')}`, tr('contra la roca', 'into the rock'), false, 1.4, true);
      sh.fallEvent = null;
    }
    if (sh.fallEvent === 'lava') {                       // ÍO: caída desde un desvío → eliminada
      if (sh === ship) { hud.banner(tr('Eliminado', 'Eliminated'), tr('Tragado por la lava', 'Swallowed by the lava'), true, 3.2); G.chase.addShake(1.2); }
      else if (G.track.delta(ship.s, sh.s) < 900) hud.banner(`${sh.name} ${tr('eliminada', 'eliminated')}`, tr('en la lava', 'in the lava'), false, 1.4, true);
      sh.fallEvent = null;
    }
    if (sh.fallEvent) {
      if (sh === ship) {
        if (sh.fallEvent === 'fell') { hud.banner(tr('Fuera de pista', 'Off the track'), tr('Caída al vacío', 'Into the void'), false, 2.0); audio.whoosh(); G.chase.addShake(0.6); }
        else { hud.banner(tr('De vuelta', 'Back on track'), '', false, 1.2, true); G.chase.snap(sh); }
      }
      sh.fallEvent = null;
    }
  }
  if (running) {
    G.pickups.update(dt, G.ships, (sh, it) => {
      if (it.type === 'D') {                               // esfera dorada (HELIX): turbo doble
        sh.doublePad();
        if (sh === ship) { audio.chime(false); audio.ring?.(); ringFilm([255, 170, 60]); G.chase.addShake(0.8); hud.banner(tr('Turbo doble', 'Double turbo'), tr('Esfera dorada · velocidad máxima', 'Golden sphere · full speed'), false, 1.8, true); }
        return;
      }
      if (it.type === 'B') {
        sh.megaPad();
        if (sh === ship) { audio.chime(false); audio.ring?.(); ringFilm([70, 150, 255]); G.chase.addShake(0.5); hud.banner(tr('Mega turbo', 'Mega turbo'), tr('Esfera azul · agárrate', 'Blue sphere · hold on'), false, 1.8, true); }
        return;
      }
      if (it.type === 'P') {                               // esfera púrpura: el siguiente cohete es el de doble impacto
        sh.ammo = Math.max(1, Math.min(CONFIG.maxAmmo ?? 2, sh.ammo + 1)); sh.heavy = 1;
        G.training?.onPick(sh, it);
        if (sh === ship) { audio.chime(true); audio.ring?.(); ringFilm([150, 40, 255]); hud.banner(tr('Cohete de doble impacto', 'Double-impact rocket'), IS_TOUCH ? tr('Dos cargas · pulsa COHETE', 'Two warheads · tap ROCKET') : tr('Dos cargas · F disparar', 'Two warheads · F fire'), false, 1.8, true); }
        return;
      }
      if (it.type === 'G') sh.boostPad(); else sh.ammo = Math.min(CONFIG.maxAmmo ?? 2, sh.ammo + 1);
      G.training?.onPick(sh, it);
      if (sh === ship) {
        if (it.type === 'G') audio.charge(); else audio.chime(true);
        hud.banner(it.type === 'G' ? tr('Energía de boost +45 %', 'Boost energy +45%') : tr('Cohete listo', 'Rocket ready'), it.type === 'R' ? (IS_TOUCH ? tr('Pulsa COHETE', 'Tap ROCKET') : `${ctlHint('fire')} · ${tr('disparar', 'fire')}`) : (IS_TOUCH ? tr('Toca BOOST para un impulso · mantén para más', 'Tap BOOST for a burst · hold for more') : `${ctlHint('boost')} · boost`), false, 1.2, true);
      }
    });
    // anillos de carrera (EUROPA): reparan el blindaje, recargan dos cohetes y dan un empujón
    G.circuitFx?.passRings?.(G.ships, (sh, gate) => {
      // CERES TRANSIT: carteles de zona, agarre en la pared, rebufo de iones e impactos
      if (gate?.kind === 'banner') { if (sh === ship && sh.race?.lap === 1) hud.banner(gate.title, tr(...gate.sub), false, 2.4, true); return; }
      if (gate?.kind === 'grip') { if (sh === ship) { hud.banner('MAG GRIP', tr('Poca velocidad: el imán no sujeta', 'Too slow: the magnet slips'), false, 1.2, true); G.chase.addShake(0.3); } return; }
      if (gate?.kind === 'ion') { sh.hull = Math.min(sh.maxHull, sh.hull + 1); sh.setDamage(); if (sh === ship) { audio.chime(false); hud.banner(tr('Rebufo de iones', 'Ion wake'), tr('Blindaje +1', 'Armor +1'), false, 1.4, true); } return; }
      if (gate?.kind === 'meteor') {
        if (sh.invuln > 0) return;
        sh.v *= 0.6; sh.spin = Math.max(sh.spin, 0.6); sh.stun = Math.max(sh.stun, 0.35); sh.hv += 2.5 / sh.C.mass;
        if (sh === ship) { G.chase.addShake(1.0); audio.thud(1.2); hud.banner(tr('Impacto', 'Impact'), '', false, 1.0, true); }
        return;
      }
      // CALORIS: columnas y prensas. Cada choque cuesta un punto de blindaje (como un cohete) y puede eliminar
      // TRITON CHASM: turbulencia de los géiseres
      if (gate?.kind === 'shake') { if (sh === ship) G.chase.addShake(gate.k); return; }
      if (gate?.kind === 'obstacle') {
        const res = sh.hit(); if (!res) return;
        const d = sh.root.position.distanceTo(ship.root.position);
        G.fx.sparks.burst(gate.pos, sh.fwd.clone().multiplyScalar(-0.3), res === 'destroyed' ? 90 : 50, 20);
        if (d < 500) audio.thud(Math.max(0.3, 1.2 - d / 400));
        if (res === 'destroyed') { for (let k = 0; k < 3; k++) G.missiles.explode(sh.root.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4)), true); if (d < 700) audio.boom(Math.max(0.3, 1 - d / 700) * 1.3); }
        if (sh === ship) {
          G.chase.addShake(res === 'destroyed' ? 1.5 : 1.0);
          if (res === 'destroyed') hud.banner(tr('Eliminado', 'Eliminated'), tr('Destrozada contra la estructura', 'Wrecked against the structure'), true, 3.2);
          else hud.banner(ship.hull === 1 ? tr('Blindaje crítico', 'Critical armor') : tr('Colisión', 'Collision'), `${tr('Blindaje', 'Armor')} ${ship.hull}/${ship.maxHull}`, true, 1.6);
        } else if (res === 'destroyed' && d < 900) hud.banner(`${sh.name} ${tr('eliminada', 'eliminated')}`, tr('contra la estructura', 'against the structure'), false, 1.4, true);
        return;
      }
      if (gate?.kind === 'impact') { G.fx.sparks.burst(gate.pos, new THREE.Vector3(0, 0.7, 0), 60, 26); if (gate.pos.distanceTo(ship.root.position) < 350) { audio.boom(0.6); G.chase.addShake(0.25); } return; }
      if (gate?.kind === 'rockets') {                    // anillo de cohetes (PHOBOS): solo recarga
        const n = gate.ammo ?? 2; const mx = CONFIG.maxAmmo ?? 2; sh.ammo = mx > 2 ? Math.min(mx, sh.ammo + n) : Math.max(sh.ammo, n);
        if (sh === ship) { audio.ring?.(); ringFilm([255, 120, 60]); hud.banner(tr('Anillo de cohetes', 'Rocket ring'), IS_TOUCH ? tr(`Cohetes × ${sh.ammo} · pulsa COHETE`, `Rockets × ${sh.ammo} · tap ROCKET`) : tr(`Cohetes × ${sh.ammo} · F disparar`, `Rockets × ${sh.ammo} · F fire`), false, 1.6, true); }
        return;
      }
      sh.hull = sh.maxHull; sh.setDamage(); sh.ammo = (CONFIG.maxAmmo ?? 2) > 2 ? Math.min(CONFIG.maxAmmo, sh.ammo + 2) : 2;
      sh.boostPad(); sh.boost = 1; sh.boostKick = Math.max(sh.boostKick, 1.5 * (sh.C.kick || 1));
      if (sh === ship) { audio.ring?.(); ringFilm(); hud.banner(tr('Anillo', 'Ring'), tr('Blindaje restaurado · cohetes × 2 · boost', 'Armor restored · rockets × 2 · boost'), false, 1.6, true); }
    });
    for (const sh of G.ships) {
      const wants = sh === ship ? (inp.fire && !G.playerAI) : (!G.training && G.ai.get(sh)?.inp.fire);
      if (wants && sh.ammo > 0 && G.state === 'race' && G.missiles.fire(sh, G.ships) && (sh === ship || sh.root.position.distanceTo(ship.root.position) < 300)) audio.launch();
    }
  }
  G.missiles.update(dt, G.ships, (shooter, victim, result, pos, info = {}) => {
    G.training?.onHit(shooter, victim);
    if (shooter && shooter !== victim && shooter.race) { shooter.race.hits++; if (result === 'destroyed') shooter.race.kills++; }
    const d = victim.root.position.distanceTo(ship.root.position);
    const destroyed = result === 'destroyed';
    if (d < 700) audio.boom(Math.max(0.25, 1 - d / 700) * (destroyed ? 1.4 : 1));
    if (destroyed) {                                   // gran explosión
      for (let k = 0; k < 3; k++) G.missiles.explode(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4)), true);
      G.fx.sparks.burst(pos, victim.fwd.clone().multiplyScalar(0.4), 90, 30);
      if (d < 120) G.chase.addShake(destroyed && victim === ship ? 1.5 : 0.6);
    }
    if (victim === ship) {
      G.chase.addShake(1.1);
      if (destroyed) hud.banner(tr('Eliminado', 'Eliminated'), `${tr('Fuera de carrera', 'Out of the race')} · ${shooter.name}`, true, 3.2);
      else hud.banner(ship.hull === 1 ? tr('Blindaje crítico', 'Critical armor') : tr('Impacto', 'Hit'), `${tr('Blindaje', 'Armor')} ${ship.hull}/${ship.maxHull} · ${shooter.name}`, true, 1.6);
    } else if (shooter === ship) hud.banner(destroyed ? `${victim.name} ${tr('eliminada', 'eliminated')}` : `${info.double ? tr('Doble impacto', 'Double hit') : info.second ? tr('Segundo impacto', 'Second hit') : tr('Impacto', 'Hit')} · ${victim.name}`, destroyed ? tr('Fuera de carrera', 'Out of the race') : `${tr('Blindaje', 'Armor')} ${victim.hull}/${victim.maxHull}`, false, 1.6);
    else if (destroyed && d < 900) hud.banner(`${victim.name} ${tr('eliminada', 'eliminated')}`, `${tr('por', 'by')} ${shooter.name}`, false, 1.4, true);
  });
  // jugador eliminado: unos segundos viendo los restos y a la clasificación
  // jugador eliminado: cámara lenta, la cámara se aleja de los restos y enseguida la clasificación en vivo
  if (ship.out && G.state === 'race' && !G.training) {
    if (!G.slow) G.slow = { t: 0 };
    if (G.slow.t > 1.1) finish();
  }
  resolveCollisions(G.ships, track, (a, b, impact) => {
    if (a === ship || b === ship) {
      G.chase.addShake(Math.min(0.9, impact / 25));
      audio.thud(Math.min(0.8, impact / 30));
      const p = a.root.position.clone().lerp(b.root.position, 0.5);
      G.fx.sparks.burst(p, ship.velocity.clone().normalize().multiplyScalar(0.2), 16, 8 + impact * 0.3);
    }
  }, dt);
  for (const sh of G.ships) sh.updateTransform();

  if (running) {
    for (const sh of G.ships) {
      const crossed = lapTrack(sh);
      if (sh === ship && crossed && G.state === 'race') playerLap();
    }
    updateStandings();
  }

  if (G.state === 'race' && !ship.out) {
    race.lapTime += dt;
    const s = ship.s, ps = ship.race.prevS;
    const next = track.sectors[race.sectorIdx + 1];
    if (next && s >= next.s && s - next.s < 100 && ship.race._lastSector !== race.sectorIdx + 1 && track.delta(next.s, s) >= 0 && track.delta(next.s, s) < 100) {
      race.sectorIdx++;
      ship.race._lastSector = race.sectorIdx;
      race.sector = race.sectorIdx + 1;
      const split = race.lapTime;
      const key = `${race.sectorIdx}`;
      const prevBest = race.bestSplits[key];
      const delta = prevBest !== undefined ? split - prevBest : null;
      if (prevBest === undefined || split < prevBest) race.bestSplits[key] = split;
      hud.banner(`Sector ${String(race.sector).padStart(2, '0')} · P${race.pos}`, delta === null ? fmt(split) : `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(2)}`, delta !== null && delta > 0, 2.2, true);
    }
    race.wrongWay = Math.cos(ship.psi) < -0.2 && ship.v > 5;
  }

  if (G.state === 'finished') {
    race.resultsTimer -= dt;
    if (race.resultsTimer <= 0) { cupPoints(); G.lastResult = G.order.map((sh) => sh.name); renderStandings(); race.resultsTimer = 0.5; }
  }

  // impactos contra el muro (jugador)
  if (ship.wallHit > 3) {
    G.chase.addShake(Math.min(1.2, ship.wallHit / 40));
    audio.thud(Math.min(1, ship.wallHit / 50));
    G.fx.sparks.burst(ship.root.position, ship.velocity.clone().normalize().multiplyScalar(0.3), 30, 12 + ship.wallHit * 0.2);
  } else if (ship.scraping > 0.9 && Math.random() < 0.6) {
    const side = Math.sign(ship.x);
    const p = ship.root.position.clone().addScaledVector(G.track.sample(ship.s, G.track.frame()).right, side * 1.0);
    G.fx.sparks.burst(p, ship.velocity.clone().normalize().multiplyScalar(-0.2), 3, 10);
  }
  if (ship.deckScrape > 0.08 && !ship.out) G.chase.addShake(Math.min(0.25, ship.deckScrape * 0.6) * dt * 10);
  if (input.hit('ActCamera')) hud.el.cam.textContent = G.chase.cycle().label;
  if (G.training && G.training.update(G.realDt ?? dt, inp)) { endTraining(); return; }
  if (ship.quickEvent) { audio.whoosh(); G.chase.addShake(0.12); }
  for (const sh of G.ships) sh.quickEvent = false;
  const spect = spectateTarget();
  if (spect !== G.spectOn) { G.spectOn = spect; if (spect !== ship) G.chase.snap(spect); }
  G.chase.update(spect, dt);
  if (ship.out && G.slow && G.slow.t < 2.6) orbitWreck(ship);
  hud.update(race, ship, dt, G.ships);
  input.touch.setBoost(ship.boost);
  audio.engine(Math.min(1.3, ship.v / ship.C.vmax), ship.throttle, ship.boosting || ship.boostKick > 0 ? 1 : 0);
}

// tras la eliminación: primero los restos vistos desde lejos (sin humo en la cara de la cámara), luego la nave en cabeza
function spectateTarget() {
  const ship = G.ship;
  if (!ship.out || !G.slow || G.slow.t < 2.6) return ship;
  return G.order.find((s) => !s.out && !s.race.finished) || G.order.find((s) => !s.out) || ship;
}
const _ow = new THREE.Vector3(), _or = new THREE.Vector3();
function orbitWreck(sh) {
  const t = G.slow.t, a = 0.8 + t * 0.35, d = 26 + t * 9, h = 9 + t * 5;
  _ow.copy(sh.root.position);
  camera.position.copy(_ow).addScaledVector(sh.fwd, -Math.cos(a) * d).addScaledVector(_or.crossVectors(sh.fwd, sh.upv).normalize(), Math.sin(a) * d).addScaledVector(sh.upv, h);
  camera.lookAt(_ow.addScaledVector(sh.upv, 1.5));
}

function playerLap() {
  const r = G.race;
  r.times.push(r.lapTime);
  if (r.lapTime < r.best) r.best = r.lapTime;
  if (G.ship.race.finished && !G.training) { finish(); return; }
  G.hud.banner(G.ship.race.lap === r.laps ? `${tr('Última vuelta', 'Final lap')} · P${r.pos}` : `${tr('Vuelta', 'Lap')} ${G.ship.race.lap} · P${r.pos}`, fmt(r.lapTime), false, 2.6);
  r.lapTime = 0; r.sectorIdx = 0; r.sector = 1; G.ship.race._lastSector = 0;
  audio.beep(true);
}

function finish() {
  const r = G.race;
  G.state = 'finished';
  audio.setEngines(false);                 // clasificación sin motores: cambio de tono
  r.finishedAt = r.total;
  updateStandings();
  G.playerAI = new AIDriver(G.ship, G.track, { skill: 0.85 });
  G.playerAI.cruise = 0.72;
  // puntos del campeonato (se sobrescriben si la carrera se repite)
  cupPoints();
  G.lastResult = G.order.map((sh) => sh.name);
  const nx = nextCircuit();
  const unlocking = nx && !G.unlocked.has(nx.id) && nx.unlockAfter === G.circuitId;
  if (unlocking) unlock(nx.id);
  if (!G.ship.out) { G.done.add(G.circuitId); store.set('sarus-done', [...G.done]); }
  const atlasNew = atlasEarn(G.circuitId, r.pos, G.ship.out);
  if (houseEarn(G.ship.def.node, G.ship.out)) atlasNew.push(`${tr('cajón de', 'drawer of')} ${G.ship.def.name}`);
  if (r.best < (G.best[G.circuitId] ?? Infinity)) { G.best[G.circuitId] = r.best; store.set('sarus-best', G.best); }
  const last = G.cup && G.cup.round === CIRCUITS.length - 1;
  if (last && !G.ship.out) jaqueSave({ house: G.ship.name, circuit: G.circuit.name, pos: ord(r.pos), time: fmt(r.finishedAt) });
  const dnf = G.ship.out;
  $('resLabel').textContent = last ? tr('Campeonato · clasificación final', 'Championship · final standings') : `${G.circuit.name} · ${dnf ? tr('Eliminado', 'Eliminated') : tr('Carrera terminada', 'Race finished')}`;
  $('resPos').textContent = dnf ? 'DNF' : ord(r.pos);
  $('resTotal').textContent = dnf ? `${tr('Vuelta', 'Lap')} ${Math.min(G.ship.race.lap, r.laps)} ${tr('de', 'of')} ${r.laps}` : fmt(r.finishedAt);
  const me = G.ship.race, cp = combatPts(G.ship), pp = dnf ? 0 : POINTS[r.pos - 1] || 0;
  $('resBest').textContent = `${tr('Mejor vuelta', 'Best lap')} ${r.best < Infinity ? fmt(r.best) : '—'} · +${pp + cp} pts` + (me.hits ? ` (${me.hits} ${tr('impactos', 'hits')}${me.kills ? ` · ${me.kills} ${tr('eliminadas', 'eliminated')}` : ''})` : '');
  const nb = $('nextBtn');
  nb.hidden = !(nx && G.unlocked.has(nx.id));
  if (nx) nb.textContent = `${G.cup ? tr('Siguiente carrera', 'Next race') : tr('Siguiente circuito', 'Next circuit')} · ${nx.name}`;
  const cut = cutPreview(), meOut = cut.includes(G.ship);
  $('resCut').hidden = !cut.length;
  $('resCut').className = 'res-cut' + (meOut ? ' me' : '');
  // la regla es la misma para todas (Dear, 3-12): si tu nave cae en el corte, tu campeonato termina aquí; ya no se puede
  // repetir la carrera para salvarse (las rivales nunca han podido)
  if (meOut) G.cup.over = true;
  if (cut.length) $('resCut').textContent = meOut
    ? tr(`Fuera del campeonato · eliminado en la carrera ${G.cup.round + 1} de ${CIRCUITS.length} · el próximo campeonato empieza en ${CIRCUITS[0].name}`, `Out of the championship · eliminated in race ${G.cup.round + 1} of ${CIRCUITS.length} · the next championship starts at ${CIRCUITS[0].name}`)
    : `${tr('Quedan fuera del campeonato', 'Out of the championship')} · ${cut.map((s) => s.name).join(' · ')}`;
  if (meOut) nb.hidden = true;
  for (const k of ['KeyR', 'KeyV']) { const b = document.querySelector(`#results [data-key="${k}"]`); if (b) b.hidden = !!meOut; }
  $('resUnlock').hidden = !unlocking;
  if (unlocking) $('resUnlock').textContent = `${tr('Desbloqueado', 'Unlocked')} · ${nx.name}`;
  $('resAtlas').hidden = !atlasNew.length;
  if (atlasNew.length) $('resAtlas').textContent = `${tr('Nuevo en tu Atlas', 'New in your Atlas')} · ${atlasLine(G.circuitId)?.[0] || ''} · ${atlasNew.join(' · ')}`;
  r.resultsTimer = 0;
  if (!dnf) G.hud.banner(r.pos === 1 ? tr('Victoria', 'Victory') : `${tr('Meta', 'Finish')} · ${ord(r.pos)}`, fmt(r.finishedAt), false, 3);
  setTimeout(() => { if (G.state === 'finished') { renderStandings(); $('results').hidden = false; } }, dnf ? 500 : 1600);
  audio.beep(true);
}

// puntos de la ronda: las eliminadas no puntúan (se recalcula mientras el resto termina)
// ── Eliminación progresiva del campeonato ──
// Tras cada carrera quedan fuera las últimas de la clasificación general (puntos acumulados; desempate: la última carrera).
//   progressive: una por carrera hasta PHOBOS (salvo tras las tres primeras), cinco en el corte de PHOBOS y otra por carrera después (20 → 5 en la final, como antes)
//   phobos:      nadie hasta PHOBOS, cinco en su corte y otra por carrera después (20 → 9 en la final)
G.cutMode = store.get('sarus-cut', 'progressive');
function cutsAfter(round) {
  if (G.cutMode === 'off' || round >= CIRCUITS.length - 1) return 0;
  const ph = CIRCUITS.findIndex((c) => c.id === 'phobos');
  if (round === ph) return 5;
  if (round < ph) return G.cutMode === 'progressive' && round > 2 ? 1 : 0;     // las tres primeras carreras no eliminan: con CALORIS, TRITON y PLUTÓN el total de cortes no cambia
  return 1;
}
function alive() { const out = G.cup?.out || new Set(); return G.fleet.filter((s) => !out.has(s.name)); }
// quiénes quedarían fuera al cerrar esta carrera (no se aplica hasta pasar a la siguiente)
function cutPreview() {
  if (!G.cup) return [];
  const n = cutsAfter(G.cup.round); if (!n) return [];
  const tot = cupTotals(), last = G.cup.results[G.cup.round] || new Map();
  const field = G.ships.filter((s) => tot.has(s.name));   // solo las que han corrido esta carrera (en ligera rotan)
  const at = (sh) => { const i = (G.order || []).indexOf(sh); return i < 0 ? 99 : i; };   // a igualdad, cae la peor clasificada en esta carrera
  field.sort((a, b) => tot.get(a.name) - tot.get(b.name) || (last.get(a.name) ?? -1) - (last.get(b.name) ?? -1) || at(b) - at(a));
  return field.slice(0, Math.min(n, Math.max(0, field.length - 2)));
}

function cupPoints() {
  if (G.cup) G.cup.results[G.cup.round] = new Map(G.order.map((sh, i) => [sh.name, racePts(sh, i)]));
}

function cupTotals() {
  const out = G.cup?.out || new Set();
  const tot = new Map(G.fleet.filter((sh) => !out.has(sh.name)).map((sh) => [sh.name, 0]));
  for (const res of G.cup.results) if (res) for (const [k, v] of res) if (tot.has(k)) tot.set(k, tot.get(k) + v);
  return tot;
}

function setTwoCols(n) {
  const el = $('standings'), two = n > 8;
  el.classList.toggle('two', two);
  el.style.gridTemplateRows = two ? `repeat(${Math.ceil(n / 2)}, auto)` : '';
}

function renderStandings() {
  if (G.cup && G.cup.round === CIRCUITS.length - 1 && G.cup.results[G.cup.round]) {
    const tot = cupTotals(), race = G.cup.results[G.cup.round];
    const rows = [...G.ships].sort((a, b) => tot.get(b.name) - tot.get(a.name) || race.get(b.name) - race.get(a.name));
    setTwoCols(rows.length);
    $('standings').innerHTML = rows.filter((sh) => tot.has(sh.name)).map((sh, i) => `<li class="${sh === G.ship ? 'me' : ''}"><span>${i + 1}</span><b>${sh.name}</b><em>${tot.get(sh.name)} pts <small>+${race.get(sh.name) ?? 0}</small></em></li>`).join('');
    return;
  }
  const L = G.track.length, lead = G.order[0], cutSet = new Set(G.cup ? cutPreview() : []);
  setTwoCols(G.order.length);
  $('standings').innerHTML = G.order.map((sh, i) => {
    const r = sh.race;
    let t;
    if (sh.out) t = tr('Eliminada', 'Eliminated');
    else if (r.finished) t = i === 0 ? fmt(r.finishTime) : `+${(r.finishTime - lead.race.finishTime).toFixed(2)}`;
    else {
      const gap = (lead.race.finished ? G.race.laps * L : lead.race.progress) - r.progress;
      t = gap > L ? `+${Math.floor(gap / L)} ${tr('v', 'lap')}` : tr('en pista', 'on track');
    }
    const c = sh.race.hits ? ` <i class="cb">✶${sh.race.hits}${sh.race.kills ? ' ✕' + sh.race.kills : ''}</i>` : '';
    const pts = `${c} <small>+${racePts(sh, i)}</small>`;
    const gone = G.state === 'finished' && cutSet.has(sh) ? ' cut' : '';
    return `<li class="${sh === G.ship ? 'me' : ''}${gone}"><span>${i + 1}</span><b>${sh.name}</b><em>${t}${pts}</em></li>`;
  }).join('');
}

function restart(withIntro = false) {
  G.slow = null; G.spectOn = null;
  $('results').hidden = true;
  $('pause').hidden = true;
  G.paused = false;
  if (withIntro) { startIntro(); return; }
  audio.setEngines(true);
  resetRace();
  G.state = 'countdown';
  G.race.countdown = 3.6;
  G.hud.show(true);
}

// ── Daño visible: humo, chispas y fuego según los impactos; restos humeando; roces del casco con el tablero ──
const _dp = new THREE.Vector3(), _dv = new THREE.Vector3(), _dl = new THREE.Vector3();
// Película de luz azul sobre la pantalla al cruzar un anillo
function ringFilm(rgb = [80, 190, 255]) {
  let el = document.getElementById('ringFilm');
  if (!el) {
    el = document.createElement('div'); el.id = 'ringFilm';
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;mix-blend-mode:screen;background:radial-gradient(ellipse at 50% 55%, rgba(80,190,255,0) 30%, rgba(70,180,255,0.32) 72%, rgba(150,225,255,0.7) 100%), linear-gradient(180deg, rgba(120,220,255,0) 0%, rgba(120,220,255,0.35) 48%, rgba(190,240,255,0.55) 50%, rgba(120,220,255,0.35) 52%, rgba(120,220,255,0) 100%);background-size:100% 100%, 100% 260%;';
    document.body.appendChild(el);
  }
  const [r, g, b] = rgb, c = (k) => `rgba(${r},${g},${b},${k})`, l = (k) => `rgba(${Math.min(255, r + 70)},${Math.min(255, g + 50)},${Math.min(255, b + 30)},${k})`;
  el.style.background = `radial-gradient(ellipse at 50% 55%, ${c(0)} 30%, ${c(0.32)} 72%, ${l(0.7)} 100%), linear-gradient(180deg, ${l(0)} 0%, ${l(0.35)} 48%, ${l(0.55)} 50%, ${l(0.35)} 52%, ${l(0)} 100%)`;
  el.style.backgroundSize = '100% 100%, 100% 260%';
  el.getAnimations().forEach((a) => a.cancel());
  el.animate([{ opacity: 1, backgroundPosition: '0 0, 0 100%' }, { opacity: 0.55, offset: 0.35 }, { opacity: 0, backgroundPosition: '0 0, 0 0%' }], { duration: 1100, easing: 'ease-out' });
}

function emitDamage(dt) {
  if (G.state === 'title' || G.state === 'select') return;
  const D = G.fx.damage;
  for (const sh of G.ships) {
    if (sh.root.position.distanceToSquared(camera.position) > 450 * 450) continue;
    const lvl = sh.out ? 1.4 : (sh.maxHull - sh.hull) / Math.max(1, sh.maxHull - 1);
    // roce con el tablero: chispas en el punto de contacto, fuego si dura
    if (sh.deckScrape > 0.03 && sh.scrapePt && sh.v > 15) {
      sh.worldPoint(sh.scrapePt, _dp);
      const n = Math.min(6, 1 + sh.deckScrape * 25) * (sh === G.ship ? 1 : 0.5);
      G.fx.sparks.burst(_dp, _dv.copy(sh.fwd).multiplyScalar(-0.5), n < 1 ? (Math.random() < n ? 1 : 0) : Math.round(n), 6 + sh.v * 0.08);
      if (sh.scrapeT > 0.5) for (let k = 0; k < 2; k++) D.fire.emit(_dp, _dv.copy(sh.velocity).multiplyScalar(0.4).add({ x: 0, y: 1.5, z: 0 }), 0.22, 0.7, 0.2, 2, 2);
    }
    if (lvl <= 0) continue;
    sh._dmgAcc = (sh._dmgAcc || 0) + dt;
    const step = sh.out ? (QUALITY.lite ? 1 / 9 : 1 / 22) : 1 / (6 + lvl * 22) * (QUALITY.lite ? 1.6 : 1);
    if (sh._dmgAcc < step) continue;
    const n = Math.min(4, Math.floor(sh._dmgAcc / step)); sh._dmgAcc -= n * step;
    for (let k = 0; k < n; k++) {
      _dl.set((Math.random() - 0.5) * sh.size.x * 0.4, sh.size.y * 0.25, (Math.random() - 0.3) * sh.length * 0.3);
      sh.model.localToWorld(_dp.copy(_dl).divideScalar(CONFIG.shipScale || 1));
      _dp.addScaledVector(sh.upv, 0.5);
      _dv.copy(sh.velocity).multiplyScalar(0.25).addScaledVector(sh.upv, 3 + Math.random() * 2.5);
      if (sh.out) {                                            // restos: columna de humo negro y llamas bajas
        D.smoke.emit(_dp, _dv, 5 + Math.random() * 3, 1.2, 10 + Math.random() * 6, 0.35, 2.6);
        if (Math.random() < 0.8) D.fire.emit(_dp, _dv.multiplyScalar(0.6), 0.35 + Math.random() * 0.25, 1.4 + Math.random() * 0.8, 0.3, 1.5, 3);
        if (Math.random() < 0.03) G.fx.sparks.burst(_dp, _dv.set(0, 0.6, 0), 6, 6);
      } else {
        D.smoke.emit(_dp, _dv, 0.7 + lvl * 1.3, 0.35 + lvl * 0.3, 1.4 + lvl * 2.6, 1.2, 2.5);
        if (lvl >= 0.5 && Math.random() < lvl * 0.25) G.fx.sparks.burst(_dp, _dv.copy(sh.fwd).multiplyScalar(-0.4), 3, 8);
        if (lvl >= 0.75) D.fire.emit(_dp, _dv.copy(sh.velocity).multiplyScalar(0.6), 0.18 + Math.random() * 0.12, 0.9 + lvl * 0.5, 0.25, 2, 1);
      }
    }
  }
}

// ── Chispas iónicas de las toberas (color de cada escudería) ──
const _np = new THREE.Vector3(), _nv = new THREE.Vector3();
function emitIon(dt) {
  if (G.state === 'title' || G.state === 'select') return;
  for (const sh of G.ships) {
    const pw = sh.powerVis ?? sh.power ?? 0;
    if (pw < 0.3) continue;
    const near = sh.root.position.distanceToSquared(camera.position) < 250 * 250;
    if (!near) continue;
    if (sh.dead > 0) continue;
    const n = (pw > 0.9 ? 1 : 0.6) * (sh === G.ship ? 1 : 0.4);
    for (const nz of sh.nozzles) {
      for (let k = 0; k < n; k++) {
        if (n < 1 && Math.random() > n) continue;
        sh.worldPoint(nz.pos, _np);
        _nv.copy(sh.velocity).multiplyScalar(0.55).addScaledVector(sh.fwd, -(14 + pw * 24))
          .add({ x: (Math.random() - 0.5) * 3, y: (Math.random() - 0.5) * 3, z: (Math.random() - 0.5) * 3 });
        _np.addScaledVector(sh.velocity, -Math.random() * dt);
        G.fx.ion.emit(_np, _nv, sh.flame, 0.3 + Math.random() * 0.3, nz.r * 1.4 * (CONFIG.shipScale || 1) * (0.6 + pw * 0.5), 0.8);
      }
    }
  }
  G.fx.ion.update(dt, camera, renderer);
}

// ── Dificultad (se recuerda en este navegador) ──
G.diffKey = (() => { try { return localStorage.getItem('srs-difficulty') || 'normal'; } catch (e) { return 'normal'; } })();
function diff() { return CONFIG.difficulties[G.diffKey] || CONFIG.difficulties.normal; }
function setDifficulty(k) {
  if (!CONFIG.difficulties[k]) return;
  G.diffKey = k;
  try { localStorage.setItem('srs-difficulty', k); } catch (e) { /* sin almacenamiento */ }
  document.querySelectorAll('[data-diff]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.diff === k)));
}
document.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => { setDifficulty(b.dataset.diff); audio.beep(false); }));
const markCut = () => document.querySelectorAll('[data-cut]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cut === G.cutMode)));
document.querySelectorAll('[data-cut]').forEach((b) => b.addEventListener('click', () => { G.cutMode = b.dataset.cut; store.set('sarus-cut', G.cutMode); markCut(); audio.beep(false); }));
markCut();
setDifficulty(G.diffKey);

G.assistOn = true;
function setAssist(on) {
  G.assistOn = on;
  if (G.ship) G.ship.assist = on ? 1 : 0;
  const b = document.getElementById('assistBtn'); if (b) b.textContent = `${tr('Asistencia', 'Assist')} · ${on ? tr('sí', 'on') : 'no'}`;
  G.hud?.banner(`${tr('Asistencia de dirección', 'Steering assist')} · ${on ? tr('activada', 'on') : tr('desactivada', 'off')}`, '', false, 1.4);
}

// ── Bucle ──
const clock = new THREE.Clock();
const fpsEl = $('fps');
if (CONFIG.debug) fpsEl.hidden = false;
let fpsAcc = 0, fpsN = 0;
let selPrevSteer = 0;

// ── Regulador de fluidez ──
// Mide el ritmo real de imágenes en ventanas de 1 s y, si no se sostienen ~50 por segundo, quita carga por escalones
// (del menos visible al más visible); cuando lleva un buen rato holgado, prueba a devolver un escalón. Recuerda entre
// carreras y sesiones el escalón que este equipo sostiene, para no repetir la caída en cada salida, y si al devolver un
// escalón vuelve a caer, espera el doble antes de probar otra vez (sin vaivenes: cada cambio de resolución es un tirón).
const PR_MAX = Math.min(devicePixelRatio, IS_TOUCH ? Math.min(1.5, QUALITY.prMax) : QUALITY.prMax), PR_MIN = Math.min(PR_MAX, QUALITY.prMin);
const setPR = (pr) => { if (pr === perf.pr) return; perf.pr = pr; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); resize(); };
const PR0 = perf.pr;
const GOV_STEPS = [];
{ // escalones, en orden: detalle de rivales, resolución, oclusión ambiental, más resolución, decorado
  const prStep = (to) => ({ id: 'pr' + to, on: () => setPR(to), off: (prev) => setPR(prev) });
  GOV_STEPS.push({ id: 'lod', on: () => { perf.lodK = 0.62; perf.fxK = 0.6; }, off: () => { perf.lodK = 1; perf.fxK = 1; } });
  let pr = PR0; const prs = []; while (pr - 0.25 >= PR_MIN - 1e-6) { pr = +(pr - 0.25).toFixed(2); prs.push(pr); }
  if (prs.length) GOV_STEPS.push(prStep(prs.shift()));
  if (QUALITY.ao && !IS_TOUCH) GOV_STEPS.push({ id: 'ao', on: () => { aoOn = false; setView(renderPass.scene, renderPass.camera); }, off: () => { aoOn = true; setView(renderPass.scene, renderPass.camera); } });
  for (const v of prs) GOV_STEPS.push(prStep(v));
  GOV_STEPS.push({ id: 'low', on: () => { perf.low = true; if (G.world) thinInstances(G.world); }, off: () => { perf.low = false; } });   // decorado a la mitad (el ya aligerado vuelve entero en el circuito siguiente)
}
Object.assign(perf, { level: 0, lodK: 1, fxK: 1, slow: 0, calm: 0, wait: 0, probe: 25, lastUp: -1e9, frames: [], prStack: [] });
const GOV_OFF = new URLSearchParams(location.search).has('nogov');
function govSet(level, why) {
  level = Math.max(0, Math.min(GOV_STEPS.length, level));
  while (perf.level < level) { const st = GOV_STEPS[perf.level]; perf.prStack.push(perf.pr); st.on(); perf.level++; }
  while (perf.level > level) { const st = GOV_STEPS[perf.level - 1]; const prev = perf.prStack.pop(); if (!st.off) break; st.off(prev); perf.level--; }
  perf.wait = 1.5; perf.frames.length = 0; perf.acc = 0;
  try { localStorage.setItem('srs-gov', String(perf.level)); } catch (e) { /* sin almacenamiento */ }
  if (CONFIG.debug) console.info(`[SRS] fluidez: escalón ${perf.level}/${GOV_STEPS.length} (${why})`);
}
function govRestore() {   // al cargar: arranca en el escalón que este equipo sostuvo la última vez
  if (GOV_OFF) return;
  let L = 0; try { L = +(localStorage.getItem('srs-gov') || 0) || 0; } catch (e) { /* sin almacenamiento */ }
  if (perf.low) L = GOV_STEPS.length;
  if (L > 0) govSet(L, 'recordado');
}
function adaptRes() {
  const now = performance.now(), d = now - perf.last; perf.last = now;
  if (GOV_OFF || d > 250 || !['intro', 'countdown', 'race', 'finished'].includes(G.state) || G.paused) return;
  if (perf.wait > 0) { perf.wait -= d / 1000; return; }   // tras un cambio, el propio cambio ensucia la medida
  perf.frames.push(d); perf.acc += d;
  if (perf.acc < 1000) return;
  const fr = perf.frames, avg = perf.acc / fr.length, long = fr.filter((x) => x > 27).length / fr.length;
  perf.acc = 0; perf.frames = [];
  const bad = avg > 20.5 || long > 0.2;                    // por debajo de ~49 imágenes por segundo, o una de cada cinco se alarga
  if (bad) {
    perf.calm = 0;
    if (++perf.slow >= (avg > 26 ? 1 : 2) && perf.level < GOV_STEPS.length) {   // muy lento: actúa a la primera; justo: espera dos ventanas
      if (perf.upPr && perf.level === 0 && perf.pr > PR0) { perf.upPr = false; perf.prCeil = true; setPR(Math.max(PR0, perf.pr - 0.25)); perf.wait = 1.5; perf.slow = 0; return; }
      if (now - perf.lastUp < 12000) perf.probe = Math.min(600, perf.probe * 2);  // el último intento de subir no aguantó: tarda el doble en volver a probar
      govSet(perf.level + (avg > 33 ? 2 : 1), `${Math.round(1000 / avg)} fps`); perf.slow = 0;
    }
    return;
  }
  perf.slow = 0;
  if (avg < 17.6 && long < 0.03) perf.calm++; else perf.calm = 0;
  // holgura comprobable (pantallas de más de 60 Hz): sube la resolución por encima de la de partida
  if (perf.level === 0 && avg < 12.5 && perf.calm >= 4 && perf.pr < PR_MAX && !perf.prCeil) { perf.calm = 0; perf.lastUp = now; perf.upPr = true; setPR(Math.min(PR_MAX, perf.pr + 0.25)); perf.wait = 1.5; return; }
  if (perf.level > 0 && perf.calm >= perf.probe && GOV_STEPS[perf.level - 1].off) { perf.calm = 0; perf.lastUp = now; govSet(perf.level - 1, 'prueba a subir'); }
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 1 / 20);
  adaptRes();
  tick(dt);
}

// LOD de naves: a partir de cierta distancia de cámara, cada rival pasa a su malla ligera (1 draw call, ~1,8k triángulos).
const LOD_D = LITE ? 42 : 85, LOD_LOW = 26;
const MAX_FULL = LITE ? 4 : 7, MAX_FULL_LOW = LITE ? 3 : 4, _near = [];
const NEAR_FULL = LITE ? 22 : 34, NEAR_EXTRA = LITE ? 4 : 7;   // sin nivel intermedio: radio (m) en el que una rival siempre va completa, y cuántas pueden pasar del presupuesto
// Tres niveles (27–28 nov. 2026): completa, intermedia (tools/mid.mjs: mismos vértices y materiales, ~9k triángulos; 5k en ligera)
// y malla ligera (1,8k, color en vértices). La intermedia es indistinguible a partir de unos 15 m y cuesta poco, así que:
// · completa: solo a quemarropa (MID_R) y como mucho K + NEAR_EXTRA naves;
// · malla ligera: SOLO cuando la nave ya es pequeña en pantalla (FAR_D, distancia corregida por el zoom), nunca por presupuesto;
// · el regulador de rendimiento y la intro ahorran pasando naves de completa a intermedia, no a malla ligera.
// (La primera versión, del 27, recortaba con un tope de 14 naves, MID_D = 55 m y el regulador: en la parrilla y con el
// regulador activo salían mallas ligeras a pocos metros. Dear lo vio el 28.)  ?nomid vuelve al sistema de dos niveles.
const MID_R = LITE ? 12 : 18, INTRO_FULL_R = LITE ? 18 : 32, INTRO_FAR_D = LITE ? 80 : 150, FAR_D = LITE ? 60 : 100, MAX_DRAWN = LITE ? 12 : 40;
const FX_FAR = LITE ? 260 : 420, SHADOW_FULL = 28, _camDir = new THREE.Vector3(), _rel = new THREE.Vector3();
const INTRO_LOD = +(new URLSearchParams(location.search).get('ilod') || (LITE ? 0.7 : 0.45));
// Bloqueo de versión en la salida (Dear, 3-12): desde la intro hasta que arranca la carrera, una nave que está en cuadro
// nunca baja de nivel (completa → intermedia → ligera); solo sube. Bajar se permite cuando sale de cuadro.
// Así el corte intro → cuenta atrás (radio de nave completa 32 → 18 m) y el regulador de fluidez no la cambian a la vista.
const LOCK_R = LITE ? 70 : 110;   // más allá, la nave ya es pequeña en pantalla y el cambio no se nota
const _lodFr = new THREE.Frustum(), _lodPV = new THREE.Matrix4(), _lodS = new THREE.Sphere();
const lodLevel = (sh) => (sh.far ? 0 : sh.mid ? 1 : 2);
const setLodLevel = (sh, l) => { if (l === 2) { sh.setFar(false); sh.setMid(false); } else if (l === 1) { sh.setFar(false); sh.setMid(true); } else sh.setFar(true); };
function updateLods(inCircuit, lodDt = 1 / 60) {
  if (G.state === 'race' && G.lodGrace > 0) G.lodGrace -= lodDt;
  const lock = inCircuit && (G.state === 'intro' || G.state === 'countdown' || (G.state === 'race' && G.lodGrace > 0));
  if (lock) {
    camera.updateMatrixWorld(); _lodPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _lodFr.setFromProjectionMatrix(_lodPV);
    for (const sh of G.ships) sh._lvl0 = lodLevel(sh);
  }
  updateLodsInner(inCircuit, lock);
}
function updateLodsInner(inCircuit, lock) {
  const cp = camera.position, zoom = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / Math.tan(THREE.MathUtils.degToRad(35));
  const intro = G.state === 'intro';
  // dos niveles (naves sin intermedia o ?nomid): en la intro la cámara llega a la parrilla con todas en cuadro, umbral más corto
  const D2 = perf.low ? LOD_LOW : LOD_D * perf.lodK * (intro ? INTRO_LOD : 1);
  const D3 = (intro ? INTRO_FAR_D : FAR_D) * (perf.low ? 0.8 : 1);   // intro: la parrilla entera en cuadro, intermedias hasta más lejos
  camera.getWorldDirection(_camDir);
  _near.length = 0;
  for (const sh of G.ships) {
    if (!inCircuit || sh === G.ship) { sh.setFar(false); sh.setMid(false); sh.setFx(2); sh.setShadowProxy(false); continue; }
    _rel.subVectors(sh.root.position, cp);
    // distancia equivalente en tamaño de pantalla (a 70° de campo): con teleobjetivo la nave se ve más grande, así que cuenta
    // como más cercana. Antes se dividía por el zoom (al revés): en los planos cerrados de las intros (40–55°) las naves a
    // 60–75 m pasaban a malla ligera ocupando 60–70 px de alto (Dear, 29-11).
    const real = _rel.length(), d = real * zoom;
    sh._d = d; sh._real = real; sh._ahead = _rel.dot(_camDir);
    const D = sh.midMeshes && sh.midMeshes.length ? D3 : D2;
    if (sh.far ? d <= D * 0.88 : d <= D * 1.12) _near.push(sh); else sh.setFar(true);
  }
  // presupuesto de naves completas (en un pelotón cerrado entraban 14–21 rivales enteros a la vez: hasta 3,8 M de triángulos).
  // Quien ya estaba completo conserva el puesto mientras no lo adelante otro por más de un 15 % (sin parpadeo).
  const K = perf.low ? 2 : perf.lodK < 1 ? MAX_FULL_LOW : MAX_FULL;
  if (_near.length > 1) _near.sort((a, b) => a._d * (a.far || a.mid ? 1.15 : 1) - b._d * (b.far || b.mid ? 1.15 : 1));
  const nearR = NEAR_FULL * (perf.low ? 0.6 : 1);
  // intro: la cámara pasa a 15–30 m de la parrilla en primer plano; ahí la intermedia se notaba (hasta el 60 % del alto de
  // pantalla). Radio de nave completa más largo, con el mismo tope de naves completas (K).
  const fullR = (intro ? INTRO_FULL_R : MID_R) * (perf.low ? 0.6 : perf.lodK < 1 ? 0.8 : 1);
  const fullN = intro ? K : K + NEAR_EXTRA;
  _near.forEach((sh, i) => {
    if (sh.midMeshes && sh.midMeshes.length) {
      const full = i < fullN && sh._ahead > -6 && sh._d < fullR * (sh.mid ? 0.9 : 1.1);
      if (full) { sh.setFar(false); sh.setMid(false); }
      else if (i < MAX_DRAWN) { sh.setFar(false); sh.setMid(true); }
      else sh.setFar(true);
    } else {
      // a quemarropa nunca malla ligera: excepción al presupuesto para las muy cercanas, con tope de NEAR_EXTRA más
      const close = sh._ahead > -6 && sh._real < nearR * (sh.far ? 0.9 : 1.1);
      sh.setFar(!(i < K || (close && i < K + NEAR_EXTRA)));
    }
  });
  // bloqueo: deshace cualquier bajada de nivel de una nave en cuadro (antes de decidir llamas y sombras)
  if (lock) for (const sh of G.ships) {
    if (sh === G.ship || sh._lvl0 === undefined) continue;
    if (lodLevel(sh) < sh._lvl0 && sh._real < LOCK_R && _lodFr.intersectsSphere(_lodS.set(sh.root.position, 9))) setLodLevel(sh, sh._lvl0);
  }
  for (const sh of G.ships) {
    if (!inCircuit || sh === G.ship) continue;
    // llamas, halos y estelas de los rivales: completas cerca; solo el destello lejos; nada si quedan detrás de la cámara o muy lejos
    sh.setFx(sh._ahead < -25 || sh._real > FX_FAR * perf.fxK ? 0 : sh.far ? 1 : 2);
    // sombra de los rivales: la intermedia no proyecta sombra propia, y a más de SHADOW_FULL m tampoco la completa: la proyecta su malla ligera
    if (QUALITY.shadows) sh.setShadowProxy(!sh.far && (sh.mid || sh._real > SHADOW_FULL * perf.lodK));
  }
}

const titleEl = document.getElementById('title');
function tick(dt) {
  if (G.state === 'loading') { if (cab) cabFrame(dt); else renderer.render(scene, camera); return; }
  if (G.state === 'travel') { input.endFrame(); return; }

  renderer.info.reset();
  input.poll();
  // teclas globales
  if (ctlUI.isOpen()) { if (!ctlUI.isListening() && input.hit('Escape', 'PadB')) ctlUI.close(); }
  else if (G.state === 'menu' && cab?.activa) { if (input.hit('PadA', 'PadStart', 'PadB')) cab.saltar(); }
  else if (G.state === 'menu' && $('settings').hidden && $('atlas').hidden && input.hit('PadA', 'PadStart')) menuAction('race');
  else if (G.state === 'menu' && !$('settings').hidden && input.hit('Escape', 'PadB')) $('settings').hidden = true;
  else if (G.state === 'menu' && !$('atlas').hidden && input.hit('Escape', 'PadB')) $('atlas').querySelector('[data-at="close"]')?.click();
  else if (G.state === 'map' && input.hit('Escape', 'PadB')) showMenu();
  else if (G.state === 'select' && !$('plateBox').hidden) { if (input.hit('Escape', 'Enter', 'Space', 'PadA', 'PadB', 'PadStart')) closePlate(); }
  else if (G.state === 'select') {
    const st = Math.round(input.state.steer);
    if (input.hit('ArrowLeft', 'KeyA') || (st < 0 && selPrevSteer >= 0 && !input.keys.size)) stepChoice(-1);
    if (input.hit('ArrowRight', 'KeyD') || (st > 0 && selPrevSteer <= 0 && !input.keys.size)) stepChoice(1);
    selPrevSteer = st;
    if (input.hit('Enter', 'Space', 'PadA', 'PadStart') && $('lineage').hidden) confirmChoice();
    if (input.hit('Escape', 'PadB')) showMenu();
    const fams = [null, ...FAMILIES.map((f) => f.id)], fi = fams.indexOf(G.family);
    if (input.hit('ArrowUp', 'KeyW')) setFamily(fams[(fi - 1 + fams.length) % fams.length]);
    if (input.hit('ArrowDown', 'KeyS')) setFamily(fams[(fi + 1) % fams.length]);
  }
  else if (G.state === 'intro' && input.hit('Enter', 'Space', 'Escape', 'PadA', 'PadStart')) { G.intro.t = G.intro.duration - 0.01; }
  else if (['countdown', 'race', 'finished'].includes(G.state)) {
    if (input.hit('KeyP', 'Escape', 'PadStart') && G.state !== 'finished') { G.paused = !G.paused; $('pause').hidden = !G.paused; if (G.state !== 'finished') audio.setEngines(!G.paused); }
    const cupOver = G.state === 'finished' && G.cup?.over;   // eliminado del campeonato: ni repetir ni cambiar de nave
    if (!cupOver && input.hit('KeyR', 'PadSelect')) restart(false);
    if (G.paused && input.hit('KeyI')) restart(true);
    if (!cupOver && (G.paused || G.state === 'finished') && input.hit('KeyV')) goSelect();
    if (G.state === 'finished' && input.hit('KeyN')) goNext();
    if (input.hit('KeyH')) setAssist(!G.assistOn);
  }
  if (input.hit('KeyM')) audio.toggleMute();
  document.body.classList.toggle('racing', (G.state === 'countdown' || G.state === 'race') && !G.paused);

  const inCircuit = G.state !== 'select' && G.state !== 'map';
  if (G.state === 'select') {
    G.time += dt;
    G.showroom.update(dt, innerWidth / innerHeight, G.fleet);
    audio.engine(0, 0, 0, false);
  } else if (G.state === 'map') {
    G.time += dt;
    G.map.update(dt, innerWidth / innerHeight, innerWidth, innerHeight);
    audio.engine(0, 0, 0, false);
  } else if (!G.paused) {
    G.realDt = dt;
    if (G.training) dt *= G.training.timeScale;             // instante de cámara lenta al presentar cada paso
    if (G.slow) {                                          // cámara lenta tras la eliminación del jugador
      const t = (G.slow.t += dt);
      G.slow.k = t < 0.35 ? 1 - 0.82 * (t / 0.35) : t < 2.4 ? 0.18 : t < 3.6 ? 0.18 + 0.82 * ((t - 2.4) / 1.2) : 1;
      dt *= G.slow.k;
    }
    G.time += dt;
    lavaUniforms.uTime.value = G.time;
    skyUniforms.uTime.value = G.time;
    if (G.state === 'menu') {                             // cabecera: la cámara deriva despacio por el arranque del circuito
      G.intro.t = 4.7 - 4.5 * Math.cos(G.time * 0.05);
      G.intro.update(0);
      audio.engine(0, 0, 0, false);
    } else if (G.state === 'intro') {
      updateIntro(dt);
      for (const sh of G.ships) sh.update(dt, { throttle: 0, brake: 0, steer: 0, abL: 0, abR: 0, boost: false }, true);
      audio.engine(0, 0, 0, false);
    } else if (G.state !== 'title') {
      updateRace(dt);
    }
    for (const sh of G.fleet) { if (G.ships.includes(sh)) sh.trails.update(sh, dt); else for (const t of sh.trails.trails) t.mesh.visible = false; }
    emitIon(dt);
    emitDamage(dt);
    G.fx.damage.update(dt, camera, renderer);
    G.fx.engine.update(dt, camera, G.time);
    for (const sh of G.ships) sh.respawned = false;
    G.fx.sparks.update(dt, camera, renderer);
    G.fx.rockets.update(dt, camera, renderer);
  }
  if (inCircuit) G.fx.motes.update(camera, G.paused ? 0 : dt);
  if (inCircuit && !G.paused) G.circuitFx?.update(dt, camera, G);
  if (inCircuit && !G.paused) G.insignia?.update(dt);
  if (!G.flyers && G.track && G.ships.length) G.flyers = new Flyers(scene, G.track, G.ships, G.circuitId === 'olympus' ? 8 : 6);
  if (G.flyers && inCircuit && !G.paused) {
    G.flyers.update(dt, camera);
    if (G.flyers.pass) { audio.flyby(G.flyers.pass.pan, G.flyers.pass.near); G.flyers.pass = null; }   // nave que sobrevuela
  }
  if (G.flyers) G.flyers.group.visible = inCircuit;

  // dentro del túnel baja la luz global (el techo y las cuadernas ya arrojan sombra)
  trackUniforms.uTime.value = G.time;
  if (inCircuit && G.track && G.ship) setWetShips(G.ships, G.ship, G.track);
  const tn = G.structures?.tunnel;
  let inside = 0;
  if (tn && inCircuit && G.state !== 'title' && G.state !== 'menu' && G.state !== 'intro') {
    // (envuelto en [−40, L−40): un tramo cubierto de más de media vuelta, como en CALORIS, no se cuenta al revés)
    let d = G.track.wrap(G.ship.s - tn.s); if (d > G.track.length - 40) d -= G.track.length;
    inside = Math.min(THREE.MathUtils.smoothstep(d, -10, 30), 1 - THREE.MathUtils.smoothstep(d, tn.len - 30, tn.len + 10));
  }
  G.dim = (G.dim || 0) + (inside - (G.dim || 0)) * Math.min(1, dt * 3);
  const L = G.light || { sunI: 2.5, hemiI: 0.6, env: 0.85 };
  sun.intensity = L.sunI * (1 - (G.circuit?.dimSun ?? 0.8) * G.dim);
  hemi.intensity = L.hemiI * (1 - 0.55 * G.dim);
  scene.environmentIntensity = L.env * (1 - 0.6 * G.dim);
  if (G.circuit?.openBoost) renderer.toneMappingExposure = CONFIG.atmosphere.exposure * (1 + G.circuit.openBoost * (1 - G.dim));

  // la sombra sigue a la nave del jugador
  sun.target.position.copy(G.ship.root.position);
  sun.position.copy(G.ship.root.position).addScaledVector(CONFIG.atmosphere.sunDir, 300);

  // grading dinámico
  const sp = !inCircuit ? 0 : Math.min(1, G.ship.v / G.ship.C.vmaxBoost);
  const boostOn = inCircuit && (G.ship.boosting || G.ship.boostKick > 0);
  grade.uniforms.uTime.value = G.time;
  grade.uniforms.uAberr.value += ((sp * sp * 0.006 + (boostOn ? 0.008 : 0) + (inCircuit && G.ship.mega > 0 ? 0.008 : 0)) - grade.uniforms.uAberr.value) * Math.min(1, dt * 4);
  grade.uniforms.uBlur.value += ((Math.max(boostOn ? sp : 0, inCircuit && G.circuit?.cine !== false ? 0.5 * sp * sp : 0)) - grade.uniforms.uBlur.value) * Math.min(1, dt * 4);

  { // profundidad de campo por fase (def.dof: [inicio, plena, píxeles] en carrera e intro)
    const D = inCircuit && G.circuit?.dof, tgt = aoPass.enabled && aoPass.beautyRenderTarget?.depthTexture;
    dof.enabled = !!(D && tgt && QUALITY.ao);
    if (dof.enabled) {
      const [f0, f1, px] = G.state === 'intro' ? D.intro : D.race, u = dof.uniforms;
      u.tDepth.value = tgt; u.uFar.value = camera.far; u.uF0.value = f0; u.uF1.value = f1;
      u.uMax.value = px * renderer.getPixelRatio(); u.uTexel.value.set(1 / (innerWidth * renderer.getPixelRatio()), 1 / (innerHeight * renderer.getPixelRatio()));
    }
  }
  updateLods(inCircuit, dt);
  // en el menú la portada (imagen opaca) tapa la escena: no se dibuja lo que no se ve. Así la GPU y el hilo principal
  // quedan libres y el ratón responde al momento sobre los botones (con la escena de fondo pesada, el resaltado llegaba tarde)
  const behindCover = G.state === 'menu' && !titleEl.classList.contains('gone') && !titleEl.hidden;
  if (cab && G.state !== 'menu') cab.dormir();
  if (!G.noRender && behindCover && cab) cabFrame(dt);
  if (!G.noRender && !behindCover) { if (CONFIG.post) composer.render(dt); else renderer.render(renderPass.scene, renderPass.camera); }
  input.endFrame();

  if (CONFIG.debug) {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps · ${renderer.info.render.calls} draws · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris · pr ${renderer.getPixelRatio().toFixed(2)}${perf.low ? ' · low' : ''} · fluidez ${perf.level}/${GOV_STEPS.length}${LITE ? ' · lite' : ' · full'}${NOLOG ? ' · nolog' : ''} · ${BUILD}`; fpsAcc = 0; fpsN = 0; }
  }
}
// cabecera: la música arranca con el primer gesto (los navegadores no dejan sonar antes)
const firstGesture = () => { if (G.state === 'title' || G.state === 'loading' || G.state === 'menu') {
  audio.music(true);
  // la voz cae con el título: si la apertura aún no ha llegado a él, espera
  if (cab && !cab.puesto) cab.alTitulo = () => audio.titleVoice(0.35); else audio.titleVoice();
  $('cabHint').textContent = tr('Pulsa para saltar', 'Press to skip');
  // el primer gesto da el sonido; el siguiente salta la apertura
  if (cab) setTimeout(() => { const sal = () => { if (cab && (cab.estado === 'carga')) return; cab?.saltar(); removeEventListener('pointerdown', sal); removeEventListener('keydown', sal); }; addEventListener('pointerdown', sal); addEventListener('keydown', sal); }, 0);
} else audio.music(); removeEventListener('pointerdown', firstGesture); removeEventListener('keydown', firstGesture); };
addEventListener('pointerdown', firstGesture); addEventListener('keydown', firstGesture);
// diagnóstico: ?hover marca el elemento que hay bajo el ratón y su nombre (para encontrar zonas que no responden)
if (new URLSearchParams(location.search).has('hover')) {
  const tag = document.createElement('div');
  tag.style.cssText = 'position:fixed;z-index:99;pointer-events:none;font:11px/1.3 monospace;color:#fff;background:rgba(200,30,20,.85);padding:3px 6px;white-space:nowrap';
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:98;pointer-events:none;outline:2px solid #ff3c2a';
  document.body.append(box, tag);
  let fps = 0, fn = 0, ft = performance.now();
  const count = (t) => { fn++; if (t - ft > 500) { fps = Math.round(fn * 1000 / (t - ft)); fn = 0; ft = t; } requestAnimationFrame(count); };
  requestAnimationFrame(count);
  const name = (e) => e ? `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''}` : '—';
  addEventListener('pointermove', (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY), btn = el?.closest('button');
    const r = (btn || el)?.getBoundingClientRect();
    if (r) Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    tag.textContent = `${name(el)}${btn && btn !== el ? '  ⟶  ' + name(btn) : ''}  ·  ${fps} fps`;
    Object.assign(tag.style, { left: Math.min(e.clientX + 14, innerWidth - 320) + 'px', top: e.clientY + 16 + 'px' });
  }, { passive: true });
}
G.tick = tick; G.input = input; G.audio = audio; G.AIDriver = AIDriver;
G.showChoice = showChoice; G.begin = begin; G.goMap = goMap; G.menu = showMenu; G.train = startTraining; G.menuAction = menuAction; G.setFamily = setFamily; G.selectNode = (n, c) => selectNode(G.map.nodes[n - 1], c); G.store = store; G.confirm = confirmChoice; G.select = goSelect; G.next = goNext; G.pickCircuit = pickCircuit; G.buildCircuit = (id) => buildCircuit(circuitById(id));
G.renderer = renderer; G.camera = camera; G.scene = scene; G.composer = composer; G.THREE = { Frustum: THREE.Frustum, Matrix4: THREE.Matrix4 };
G.AIDriver = AIDriver; G.statsFor = statsFor; G.CONFIG = CONFIG; G.sampleShape = sampleShape; G.circuits = CIRCUITS; G.THREE = THREE; G.thin = () => thinInstances(G.world); G.perf = perf; G.gov = perf; G.govSet = govSet; G.scene = scene; G.THREE = THREE; G.composer = composer; G.aoPass = aoPass; G.setAO = (on) => { aoOn = on; setView(renderPass.scene, renderPass.camera); };
if (!location.search.includes('test')) requestAnimationFrame(frame);
// simulación acelerada para pruebas: G.sim(segundos)
G.sim = (sec, dt = 1 / 30) => { G.noRender = true; for (let t = 0; t < sec; t += dt) tick(dt); G.noRender = false; tick(0.0001); };
G.api = { goSelect, showChoice, setPlayer, confirmChoice, goNext, finish, cutPreview, alive, startIntro, endIntro, restart, buildCircuit, goMap, selectNode, tick: (dt) => tick(dt) };   // gancho de pruebas
