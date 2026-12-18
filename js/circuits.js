// Circuitos del campeonato SARUS. SELENE (Luna) y ARCADIA (Tierra) usan el mismo GLB: cambian sentido,
// relieve, atmósfera, luz, grading y materiales. El resto son circuitos generados.
import { L } from './i18n.js';
import * as THREE from 'three';
import { NODES, CIRCUIT_LORE } from './lore.js';
import { CIUDAD2 } from './salas.js';

const hex = (h) => new THREE.Color(h);

export const CIRCUITS = [
  {
    id: 'saturn',
    name: 'SELENE',
    sub: L('Luna · órbita terrestre', 'Moon · Earth orbit'),
    blurb: L('Luna · agujas habitadas sobre el mar basáltico · trazado en espejo de ARCADIA · la Tierra sobre la salida', 'Moon · inhabited spires on the basalt mare · ARCADIA mirrored · Earth above the start'),
    earth: true,                     // la Tierra ocupa el lugar de la gran luna del GLB; sin lava ni satélite
    inSectorOrder: true,
    mirror: true,                    // trazado en espejo respecto a ARCADIA (y en sentido contrario): las curvas cambian de lado
    city: 'selene',                  // torres de la estación lunar (js/selene.js)
    relief: { amplify: 1.45, hills: [[18, 6, 0.7], [9, 11, 2.1]] },
    hoverMax: 5,
    // Luna: sin aire. Cielo negro con estrellas, sol duro y bajo (sombras largas), la Tierra en el cielo.
    // La 'niebla' es solo la oscuridad: lo lejano se funde con el negro del horizonte.
    atmosphere: {
      sunDir: new THREE.Vector3(0.78, 0.26, -0.56).normalize(),
      baseDensity: 0.00011, heightDensity: 0.00022, heightFalloff: 0.004, fogMax: 0.93,
      exposure: 0.92, saturation: 0.62, redKeep: 1,
      bloom: { strength: 0.34, radius: 0.5, threshold: 0.9 },
      sky: {
        horizon: [0.085, 0.09, 0.1], zenith: [0.003, 0.004, 0.006], below: [0.03, 0.031, 0.034], zLow: 0.0, zHigh: 0.14,   // banda clara de polvo en suspensión sobre el horizonte (dic. 2026): lo lejano se funde en gris, no en negro
        glow: [0.55, 0.55, 0.58], glowK: 0.025, glowExp: 6, haloCol: [1.0, 0.97, 0.92], halo: 0.06, haloExp: 80,
        sun: [1.0, 0.98, 0.95], corona: 0.3, coronaExp: 2400, disc: 7.0, discExp: 140000,
      },
      stars: 1,
      clouds: null,
    },
    skyline: { n: 40, near: 900, far: 7000, sunBias: 0.5, h: [180, 700], color: 0x6a6c70, rough: 0.9, lamp: 0xff6a1a, seed: 5 },   // complejo minero lunar a lo lejos
    light: { sun: 0xfff6ec, sunI: 3.4, hemiSky: 0x5a6e92, hemiGround: 0x1c1d22, hemiI: 0.8, env: 0.7 },   // luz de Tierra: relleno azulado que deja leer el suelo y las torres en sombra
    grade: { tint: [1.0, 1.0, 1.02], vignette: 0.46, grain: 0.04, contrast: 0.3 },
    // pintura de pista (uniforms de dressing.js)
    paint: {
      edge: [1.0, 0.46, 0.08], chev: [0.9, 0.12, 0.05], lane: [0.86, 0.84, 0.78],
      kerbA: [0.85, 0.83, 0.78], kerbB: [0.95, 0.14, 0.05], edgeGlow: 0.45, chevGlow: 0.22, kerbGlow: 0.18,
      buoy: 0xff3c0a, guide: 0xff7a18,
    },
    structures: { dark: 0x1b1d1e, pale: 0x8f8e88, lamp: 0xff7a1c, ivory: 0xf1ece0 },
    pad: 0x1b1d1e,
    // CIUDAD2 (dic. 2026): base minera (js/luna.js). Cielo azul tinta, regolito claro y frío, sombras marinas, luz blanca con acentos ámbar
    ...(CIUDAD2 ? {
      city: 'luna', skyline: null,
      blurb: L('Luna · base minera en el mar basáltico · trazado en espejo de ARCADIA · la Tierra sobre la salida', 'Moon · mining base on the basalt mare · ARCADIA mirrored · Earth above the start'),
      atmosphere: {
        sunDir: new THREE.Vector3(0.78, 0.35, -0.56).normalize(),
        baseDensity: 0.00013, heightDensity: 0.0002, heightFalloff: 0.004, fogMax: 0.82,
        exposure: 1.04, saturation: 0.95, redKeep: 1,
        bloom: { strength: 0.36, radius: 0.55, threshold: 0.9 },
        sky: {
          horizon: [0.036, 0.066, 0.112], zenith: [0.007, 0.0145, 0.028], below: [0.024, 0.042, 0.07], zLow: 0.0, zHigh: 0.3,
          glow: [0.5, 0.6, 0.75], glowK: 0.03, glowExp: 6, haloCol: [0.92, 0.96, 1.0], halo: 0.07, haloExp: 80,
          sun: [1.0, 0.99, 0.97], corona: 0.3, coronaExp: 2400, disc: 7.0, discExp: 140000,
        },
        stars: 1, clouds: null,
      },
      light: { sun: 0xf4f7ff, sunI: 4.4, hemiSky: 0x4c668c, hemiGround: 0x161c28, hemiI: 1.15, env: 0.65 },
      grade: { tint: [0.97, 1.0, 1.05], vignette: 0.44, grain: 0.04, contrast: 0.32 },
    } : {}),
  },
  {
    id: 'arcadia',
    name: 'ARCADIA',
    sub: L('Tierra · costa de Arcadia', 'Earth · Arcadia coast'),
    blurb: L('Tierra · costa al sol · desniveles extremos', 'Earth · sunlit coast · extreme elevation changes'),
    unlockAfter: 'saturn',
    inSectorOrder: false,            // al revés que SELENE
    // mucho más desnivel; 'clamp' mantiene holgura sobre el terreno y los edificios
    relief: { amplify: 2.25, hills: [[34, 4, 0.9], [20, 7, 2.5], [9, 13, 0.3]], clamp: { below: 30, above: 26 } },
    hoverMax: 8,                     // en las crestas se despega más
    // Tarde dorada en la costa (MOOD PICS, 5 dic. 2026, tras la prueba de Dear): sigue siendo la Tierra (mar y cielo azules),
    // con el sol más bajo y cálido, bruma de miel hacia el sol que recorta torres y megaestructuras, verdes apagados.
    atmosphere: {
      sunDir: new THREE.Vector3(0.42, 0.3, -0.86).normalize(),
      baseDensity: CIUDAD2 ? 0.00007 : 0.000085, heightDensity: 0.00019, heightFalloff: 0.003, fogMax: CIUDAD2 ? 0.78 : 0.82,   // ?ciudad2: aire algo más limpio,
      exposure: 0.82, saturation: 1.12,
      bloom: { strength: 0.3, radius: 0.55, threshold: 0.92 },
      sky: {
        horizon: CIUDAD2 ? [0.88, 0.78, 0.62] : [0.92, 0.76, 0.54], zenith: [0.13, 0.3, 0.56], below: [0.18, 0.3, 0.36], zLow: -0.02, zHigh: 0.55,
        glowMix: { color: [1.0, 0.76, 0.46], exp: 4, k: 0.5 },
        glow: [1.0, 0.72, 0.4], glowK: 0.22, glowExp: 6,
        haloCol: [1.0, 0.9, 0.72], halo: 0.3, haloExp: 60,
        sun: [1.0, 0.94, 0.8], corona: 0.48, coronaExp: 700, disc: 2.3, discExp: 30000,
      },
      clouds: { scale: 1.2, cover: 0.56, opacity: 0.62, light: [1.03, 0.95, 0.85], shadow: [0.5, 0.55, 0.64] },
    },
    // ?ciudad2 (Tierra futura): las megaestructuras lejanas, más claras y con balizas blancas fijas en lugar de rojas que parpadean
    skyline: { n: 46, near: 1300, far: 8500, sunBias: 0.55, h: [260, 980], color: CIUDAD2 ? 0x8a9796 : 0x59606a, rough: 0.85, lamp: CIUDAD2 ? 0xfff2dc : 0xff4a22, blink: !CIUDAD2, seed: 3,
      windows: { color: 0xffcf96, density: 0.12, k: 1.3 }, streak: [0.66, 0.66, 0.64] },   // megaestructuras de la costa en la bruma
    light: { sun: 0xffd29c, sunI: 3.3, hemiSky: 0xa4bcd6, hemiGround: 0x4b5430, hemiI: 0.6, env: 0.8 },
    grade: { tint: [1.04, 1.0, 0.93], vignette: 0.34, grain: 0.028, contrast: 0.32 },
    paint: {
      edge: [0.95, 0.95, 0.92], chev: [0.95, 0.16, 0.5], lane: [1.0, 0.8, 0.12],
      kerbA: [1.0, 0.78, 0.08], kerbB: [0.1, 0.42, 0.92], edgeGlow: 0.08, chevGlow: 0.12, kerbGlow: 0.05,
      buoy: 0xff2a8a, guide: 0x19e0cc,
    },
    structures: { dark: 0xd2ccc0, pale: 0x8f7466, lamp: 0x19e0cc, ivory: 0xf2ebdc },   // pale: antes terracota saturado (0xc4623a)
    pad: 0xc9c3b7,
    // Recoloreado de piezas del GLB: [regex del objeto, regex del material, color | {paint:[…], cell}]
    recolor: [
      [/^LAND \| utility/, /Charcoal/, { paint: CIUDAD2 ? [0xd9d5cc, 0xc3c8c6, 0x9fb2b6, 0xb7c2ad, 0xe4dfd4] : [0xbdb6aa, 0xa89c88, 0x9a7b68, 0x8798a0, 0xb6a785], cell: 36 }],   // ?ciudad2: sin el marrón de caja de madera
      [/^Pylon/, /Charcoal/, CIUDAD2 ? { pilon: true } : 0x8f6a58],   // ?ciudad2: fuste marfil con anillos de luz (antes, poste herrumbre de andamio)
      [/^Pylon/, /Ash concrete/, CIUDAD2 ? 0xc9ccca : 0xaaa290],
      [/^Cantilever rib/, /Ash concrete/, 0x2b93a8],
      [/^Deck expansion joint/, /Charcoal/, 0xeae4d6],
      ...(CIUDAD2 ? [[/^MONOLITH \d+ \| curved launch ribbon/, /./, { pilon: true }]] : []),   // ?ciudad2: rampas de lanzamiento marfil con anillos de luz, delante de las torres jardín
      [/^MONOLITH/, /Charcoal/, { paint: [0xb1a99b, 0xa08f77, 0x8796a0, 0x9c7c69, 0xaea081], cell: 240 }],
      [/^MONOLITH/, /Ash concrete/, 0xa59b88],
      [/^MONOLITH/, /Pale mineral/, 0xc6bfb1],
      [/^CITY/, /Charcoal/, 0x9e978b],
      [/^PITS/, /Charcoal/, 0xe8e2d6],
      [/^PITS/, /Ash concrete/, 0xf2b33d],
      [/^Sector/, /Charcoal/, 0xf4f1ea],
      [/^Sector/, /Ash concrete/, CIUDAD2 ? 0xcfd6d4 : 0x8a7e72],   // ?ciudad2: módulos de servicio claros (antes, cajas de madera)
      [/^(OVERPASS|TECH|TRACK)/, /Charcoal/, 0xb4b8bc],
      [/^OVERPASS/, /Ash concrete/, 0xd9c7a4],
      [/^GUARD/, /./, 0xd9d6cf],
    ],
    // materiales enteros por nombre (sin mirar el objeto)
    matTweaks: {
      'S6 | City arterial lights': { emissive: 0xfff0c8, emissiveIntensity: 0.35 },
      'S6 | Muted cyan checkpoints': { emissive: 0x19e0cc, emissiveIntensity: 1.6 },
      'S6 | UV worn technology': { color: 0x9a9da2, metalness: 0.22 },
      'S6 | Satin silver edges': { color: 0xc9cdd1 },
      'S6 | Ivory route markers': { emissiveIntensity: 0.4 },
    },
    seaLevel: -50,                   // el mar cubre las placas bajas de la cuenca
    moons: { big: false, small: { haze: 0.72, tint: [0.8, 0.82, 0.86] } },
    env: 'arcadia',
  },
];

// Tercera fase: Marte, borde de la caldera del Olympus Mons (circuito generado en mars.js)
CIRCUITS.push({
  id: 'olympus',
  music: 'pursuit',
  name: 'OLYMPUS',
  sub: L('Marte · Olympus Mons', 'Mars · Olympus Mons'),
  blurb: L('Marte · borde de la caldera del Olympus Mons · saltos y túnel en la lava', 'Mars · rim of the Olympus Mons caldera · jumps and a lava tunnel'),
  unlockAfter: 'arcadia',
  generated: 'mars',
  wet: { k: 0.6 },                 // mundo polvoriento: asfalto menos pulido
  inSectorOrder: false,
  hoverMax: 8,
  far: 300000,
  rockets: false,
  sunFrom: 'mars',
  introHigh: 1200,                 // la intro arranca a 14 km: la niebla se aclara con la altura de la cámara (main.js)
  // Bruma industrial saturada de luz (referencias de Dear, dic. 2026): horizonte dorado, cielo alto pálido,
  // sol que quema la bruma y siluetas de torres a contraluz (skyline.js)
  atmosphere: {
    sunDir: new THREE.Vector3(0.6, 0.075, -0.8).normalize(),   // se recalcula con el trazado (marsSunDir)
    baseDensity: CIUDAD2 ? 0.000034 : 0.00006, heightDensity: CIUDAD2 ? 0.00004 : 0.00008, heightFalloff: 0.00036, fogMax: 0.88,
    exposure: 0.8, saturation: 1.0, redKeep: 0.85,
    bloom: { strength: 0.55, radius: 0.78, threshold: 0.8 },
    sky: {
      horizon: [0.98, 0.52, 0.22], zenith: [0.62, 0.5, 0.42], below: [0.6, 0.3, 0.14], zLow: -0.02, zHigh: 0.6,
      glowMix: { color: [1.0, 0.74, 0.42], exp: 4, k: 0.4 },
      glow: [1.0, 0.6, 0.26], glowK: 0.28, glowExp: 7,
      haloCol: [1.0, 0.9, 0.7], halo: 0.22, haloExp: 120,
      sun: [1.0, 0.96, 0.88], corona: 0.45, coronaExp: 1200, disc: 2.6, discExp: 50000,
      // CIUDAD2 (referencias de Dear, 17 dic. 2026): atardecer encendido, de naranja a granate, con el núcleo azul del sol marciano
      ...(CIUDAD2 ? { horizon: [0.86, 0.265, 0.06], zenith: [0.235, 0.085, 0.08], below: [0.42, 0.16, 0.07], zLow: -0.02, zHigh: 0.55, glowMix: { color: [1.0, 0.5, 0.14], exp: 6, k: 0.7 }, glow: [1.0, 0.42, 0.1], glowK: 0.16, glowExp: 10, haloCol: [1.0, 0.8, 0.45], halo: 0.4, haloExp: 110, corona: 0, disc: 0, core: { color: [0.0, 0.95, 1.5], deg: 2.9, halo: [1.05, 1.0, 0.72], ancho: 4.8, k: 0.85 } } : {}),
    },
    clouds: CIUDAD2 ? { scale: 0.7, cover: 0.6, opacity: 0.3, light: [0.95, 0.5, 0.24], shadow: [0.34, 0.14, 0.1] } : { scale: 0.7, cover: 0.66, opacity: 0.22, light: [1.0, 0.84, 0.62], shadow: [0.7, 0.46, 0.3] },
  },
  light: { sun: 0xffc994, sunI: 2.9, hemiSky: 0xd29466, hemiGround: 0x4a2212, hemiI: 0.72, env: 0.7 },
  grade: { tint: [1.06, 0.97, 0.88], vignette: 0.5, grain: 0.05, contrast: 0.36 },
  skyline: { n: CIUDAD2 ? 52 : 64, claro: CIUDAD2 ? 0.3 : 0, near: 600, far: 6000, sunBias: 0.7, h: [260, 1100], color: 0x1a100a, seed: 11, lamp: 0xff3a1a, blink: true,
    windows: { color: 0xffb46a, density: 0.5, k: 1.4, cell: [4.5, 4.2], zones: { k: 0.16 } }, streak: [0.7, 0.62, 0.55] },   // torres industriales: zonas habitadas sueltas, de lejos a oscuras (dic. 2026)
  paint: {
    edge: [0.9, 0.88, 0.84], chev: [0.95, 0.38, 0.1], lane: [0.8, 0.78, 0.74],
    kerbA: [0.86, 0.84, 0.8], kerbB: [0.9, 0.32, 0.08], edgeGlow: 0.3, chevGlow: 0.2, kerbGlow: 0.12,
    buoy: 0xff5a14, guide: 0xffb070,
  },
  structures: { dark: 0x2a2522, pale: 0x8a817a, lamp: 0xff8a3c, ivory: 0xfff0dc },
  pad: 0x2a2522,
  wind: [24, 1.2, -9],
});

// Cuarta fase: NUEVA-ITAKA, isla flotante en órbita (circuito generado en itaka.js)
CIRCUITS.push({
  id: 'itaka',
  music: 'velvet',               // Velvet Velocity (Dear, con Gemini)
  name: 'NUEVA ITAKA',
  sub: L('Órbita cislunar · sede de SARUS', 'Cislunar orbit · SARUS headquarters'),
  blurb: L('Isla flotante en órbita · tubo de cristal continuo · túneles hexagonales y dos colinas', 'Floating island in orbit · continuous glass tube · hexagonal tunnels and two hills'),
  unlockAfter: 'olympus',
  generated: 'itaka',
  inSectorOrder: false,
  hoverMax: 7,
  far: 320000,
  rockets: false,
  atmosphere: {
    sunDir: new THREE.Vector3(-0.62, 0.36, -0.7).normalize(),
    baseDensity: 0.000012, heightDensity: 0.0, heightFalloff: 0.001, fogMax: 0.55,   // resplandor de la Tierra: lo lejano se aleja en azul (dic. 2026)
    exposure: 0.95, saturation: 0.9,
    bloom: { strength: 0.34, radius: 0.55, threshold: 0.86 },
    sky: {
      horizon: [0.03, 0.05, 0.09], zenith: [0.002, 0.003, 0.006], below: [0.012, 0.018, 0.03], zLow: -0.2, zHigh: 0.25,
      glow: [0.9, 0.9, 1.0], glowK: 0.05, glowExp: 60, haloCol: [1.0, 0.97, 0.9], halo: 0.12, haloExp: 900,
      sun: [1.0, 0.98, 0.94], corona: 0.6, coronaExp: 4000, disc: 6.0, discExp: 40000,
    },
    clouds: null,
  },
  skyline: CIUDAD2 ? null : { n: 9, near: 760, far: 1500,   // ?ciudad2: en su lugar, la ciudad bajo la isla (itaka_puerto.js)
   h: [140, 560], drop: 900, free: true, cluster: { az: 1.2, spread: 0.55, clear: 300, link: [640, -40] }, color: 0x2a3038, rough: 0.45, metal: 0.7, lamp: 0x4fdcff, blink: true, seed: 23,
    windows: { color: 0xffd2a0, density: 0.5, k: 1.6, cell: [4.5, 4.2], zones: { k: 0.22 } } },   // muelles y agujas orbitales: grafito oscuro con zonas habitadas sueltas; de lejos a oscuras (Dear: la rejilla delataba el truco)
  light: { sun: 0xfff6ea, sunI: 3.2, hemiSky: 0xa9c4e4, hemiGround: 0x2c4a2a, hemiI: 0.78, env: 0.7 },   // más relleno: el prado y las copas ya no se empastan en verde oscuro
  grade: { tint: [0.98, 1.0, 1.04], vignette: 0.4, grain: 0.03, contrast: 0.24 },
  paint: {
    edge: [0.85, 0.95, 1.0], chev: [0.2, 0.8, 1.0], lane: [0.88, 0.9, 0.92],
    kerbA: [0.9, 0.92, 0.95], kerbB: [0.15, 0.7, 0.95], edgeGlow: 0.5, chevGlow: 0.35, kerbGlow: 0.2,
    buoy: 0x39d5ff, guide: 0x7fe8ff,
  },
  structures: { dark: 0x23282c, pale: 0x9aa4ab, lamp: 0x4fdcff, ivory: 0xeef6ff },
  pad: 0x23282c,
});

// Quinta fase: THARSIS SIERRA, Marte, meseta de Tharsis con los tres volcanes al fondo; estadio y ciudad
// (trazado de archivo; tharsis.js)
CIRCUITS.push({
  id: 'tharsis',
  music: 'pursuit',
  name: 'THARSIS SIERRA',
  sub: L('Marte · meseta de Tharsis', 'Mars · Tharsis plateau'),
  blurb: L('Marte · estadio y ciudad en la meseta de Tharsis · la sierra y los tres volcanes al fondo', 'Mars · stadium and city on the Tharsis plateau · the sierra and three volcanoes beyond'),
  unlockAfter: 'itaka',
  generated: 'tharsis',
  wet: { k: 0.6 },                 // mundo polvoriento: asfalto menos pulido
  inSectorOrder: false,
  hoverMax: 7,
  far: 340000,
  rockets: false,
  sunFrom: 'tharsis',
  // Bruma industrial saturada (dic. 2026): más roja que OLYMPUS; los tres volcanes siguen leyéndose al fondo
  atmosphere: {
    sunDir: new THREE.Vector3(0.95, 0.1, 0.2).normalize(),
    baseDensity: 0.00008, heightDensity: 0.00042, heightFalloff: 0.0042, fogMax: 0.84,
    exposure: 0.82, saturation: 0.95, redKeep: 0.85,
    bloom: { strength: 0.44, radius: 0.65, threshold: 0.86 },   // (dic. 2026) contraluz sin quemar la recta a blanco
    sky: {
      horizon: [0.98, 0.5, 0.22], zenith: [0.66, 0.5, 0.4], below: [0.58, 0.32, 0.18], zLow: -0.02, zHigh: 0.55,
      glowMix: { color: [1.0, 0.8, 0.5], exp: 3, k: 0.7 },
      glow: [1.0, 0.62, 0.3], glowK: 0.4, glowExp: 7,
      haloCol: [1.0, 0.9, 0.72], halo: 0.5, haloExp: 80,
      sun: [1.0, 0.94, 0.82], corona: 0.6, coronaExp: 1000, disc: 2.6, discExp: 50000,
    },
    clouds: { scale: 1.2, cover: 0.6, opacity: 0.28, light: [1.0, 0.8, 0.58], shadow: [0.66, 0.42, 0.3] },
  },
  light: { sun: 0xffc08a, sunI: 2.8, hemiSky: 0xd08c62, hemiGround: 0x4a2212, hemiI: 0.82, env: 0.6 },
  grade: { tint: [1.06, 0.97, 0.88], vignette: 0.48, grain: 0.04, contrast: 0.3 },
  skyline: { n: 48, near: 800, far: 6500, sunBias: 0.7, h: [220, 950], color: 0x1a100a, seed: 29 },
  paint: {
    edge: [1.0, 0.62, 0.25], chev: [0.95, 0.3, 0.1], lane: [0.9, 0.85, 0.78],
    kerbA: [0.92, 0.9, 0.86], kerbB: [0.12, 0.62, 0.66], edgeGlow: 0.5, chevGlow: 0.3, kerbGlow: 0.18,
    buoy: 0xff7a2a, guide: 0x48e0d4,
  },
  structures: { dark: 0x1d1b1f, pale: 0xb59a80, lamp: 0xffa040, ivory: 0xfff0d8 },
  pad: 0x1d1b1f,
  wind: [20, 1.0, -8],
});

// Sexta fase: PHOBOS, la luna de Marte. Superficie, cráter Stickney, túneles octogonales y una gran caverna
// con módulos industriales (trazado propio; phobos.js)
CIRCUITS.push({
  id: 'phobos',
  name: 'PHOBOS',
  sub: L('Marte · luna interior', 'Mars · inner moon'),
  blurb: L('Phobos · de la superficie al cráter Stickney y por dentro de la luna · Marte llena el horizonte', 'Phobos · from the surface into Stickney crater and through the moon · Mars fills the horizon'),
  unlockAfter: 'tharsis',
  generated: 'phobos',
  wet: { k: 0.7 },                 // mundo polvoriento: asfalto menos pulido
  music: 'horizon',
  motes: false,
  inSectorOrder: false,
  hoverMax: 6,
  far: 400000,
  rockets: false,
  sunFrom: 'phobos',
  atmosphere: {
    sunDir: new THREE.Vector3(0.6, 0.42, 0.6).normalize(),
    baseDensity: 0.000005, heightDensity: 0.00002, heightFalloff: 0.002, fogMax: 0.35,
    exposure: 1.0, saturation: 0.95, redKeep: 0.9,
    bloom: { strength: 0.5, radius: 0.55, threshold: 0.84 },
    sky: {
      horizon: [0.012, 0.01, 0.01], zenith: [0.001, 0.001, 0.0015], below: [0.01, 0.009, 0.009], zLow: -0.05, zHigh: 0.25,
      glow: [1.0, 0.92, 0.82], glowK: 0.04, glowExp: 20, haloCol: [1.0, 0.95, 0.88], halo: 0.08, haloExp: 900,
      sun: [1.0, 0.97, 0.92], corona: 0.35, coronaExp: 6000, disc: 6.0, discExp: 90000,
    },
    clouds: null,
  },
  light: { sun: 0xfff1e2, sunI: 2.6, hemiSky: 0x5a4a44, hemiGround: 0x2a2220, hemiI: 0.6, env: 0.35 },
  grade: { tint: [1.03, 1.0, 0.97], vignette: 0.5, grain: 0.04, contrast: 0.34 },
  paint: {
    edge: [1.0, 0.62, 0.25], chev: [1.0, 0.4, 0.15], lane: [0.9, 0.88, 0.85],
    kerbA: [0.92, 0.9, 0.86], kerbB: [1.0, 0.45, 0.15], edgeGlow: 0.55, chevGlow: 0.4, kerbGlow: 0.2,
    buoy: 0xff8a3a, guide: 0xffd2a0,
  },
  structures: { dark: 0x2a2c30, pale: 0xc9ccd0, lamp: 0xffb070, ivory: 0xfff0e0 },
  pad: 0x2a2c30,
});

// Fase del cinturón: CERES TRANSIT. Corredor abierto en un enjambre de rocas junto a Ceres: túnel de tres carriles,
// caída al vacío, hélice dentro de una geoda, pared a 55° con despegue en la cumbre y recta entre campos de fuerza (ceres.js)
CIRCUITS.push({
  id: 'ceres',
  name: 'CERES TRANSIT',
  sub: L('Cinturón principal · enjambre de Ceres', 'Main belt · Ceres swarm'),
  blurb: L('Ceres · entre rocas a contraluz · túnel de tres carriles, geoda, pared a 55° y salto sobre el nudo', 'Ceres · through backlit rocks · three-lane bore, geode, 55° wall and a jump over the knot'),
  unlockAfter: 'phobos',
  generated: 'ceres',
  wet: { k: 0.7 },                 // mundo polvoriento: asfalto menos pulido
  music: 'pursuit',
  motes: true,
  inSectorOrder: false,
  hoverMax: 7,
  far: 420000,
  rockets: false,
  sunFrom: 'ceres',
  mega: false,                                // circuito de lucha: sin esfera azul de mega turbo
  wallGrip: { slope: 0.62, v: 105 },          // THE WALL: por debajo de 380 km/h el imán no sujeta
  fallOff: true,                              // en los saltos no hay muros: quien despega torcido cae al vacío
  atmosphere: {
    sunDir: new THREE.Vector3(-0.36, 0.2, 0.91).normalize(),
    baseDensity: 0.00003, heightDensity: 0.0, heightFalloff: 0.002, fogMax: 0.7,
    exposure: 1.02, saturation: 0.92, redKeep: 0.95,
    bloom: { strength: 0.55, radius: 0.6, threshold: 0.8 },
    sky: {
      horizon: [0.014, 0.0095, 0.0065], zenith: [0.003, 0.0024, 0.002], below: [0.01, 0.0072, 0.005], zLow: -0.6, zHigh: 0.6,
      glow: [1.0, 0.58, 0.26], glowK: 0.5, glowExp: 9, haloCol: [1.0, 0.76, 0.48], halo: 0.55, haloExp: 70,
      sun: [1.0, 0.94, 0.84], corona: 0.6, coronaExp: 2400, disc: 7.0, discExp: 60000,
    },
    clouds: null,
  },
  light: { sun: 0xffe2c0, sunI: 2.8, hemiSky: 0x3a2c20, hemiGround: 0x120d09, hemiI: 0.35, env: 0.22 },
  grade: { tint: [1.04, 0.99, 0.94], vignette: 0.55, grain: 0.05, contrast: 0.36 },
  paint: {
    edge: [0.95, 0.92, 0.86], chev: [1.0, 0.64, 0.2], lane: [0.9, 0.86, 0.8],
    kerbA: [0.94, 0.92, 0.88], kerbB: [1.0, 0.6, 0.18], edgeGlow: 0.6, chevGlow: 0.5, kerbGlow: 0.25,
    buoy: 0xffa63a, guide: 0xffe2b8,
  },
  structures: { dark: 0x2c2926, pale: 0xd9d4ca, lamp: 0xffa040, ivory: 0xfff4e4 },
  pad: 0x2c2926,
});

// Séptima fase: CASSINI-7, sobre los anillos de Saturno junto a la división de Cassini (trazado inspirado en
// trazado de archivo de los años setenta; cassini.js)
CIRCUITS.push({
  id: 'cassini',
  name: 'CASSINI',
  sub: L('Saturno · anillos', 'Saturn · rings'),
  blurb: L('Saturno · sobre los anillos, junto a la división de Cassini · columnas clavadas en fragmentos de hielo', 'Saturn · above the rings, by the Cassini Division · columns driven into ice fragments'),
  unlockAfter: 'phobos',
  generated: 'cassini',
  inSectorOrder: false,
  hoverMax: 6,
  far: 400000,
  rockets: false,
  sunFrom: 'cassini',
  atmosphere: {
    sunDir: new THREE.Vector3(0.45, 0.2, -0.87).normalize(),
    baseDensity: 0.000016, heightDensity: 0.00011, heightFalloff: 0.0035, fogMax: 0.72,
    exposure: CIUDAD2 ? 1.0 : 0.9, saturation: CIUDAD2 ? 0.9 : 0.72, redKeep: 0.4,
    bloom: { strength: 0.4, radius: 0.55, threshold: 0.86 },
    sky: {
      horizon: [0.1, 0.095, 0.09], zenith: [0.004, 0.004, 0.007], below: [0.06, 0.058, 0.055], zLow: -0.05, zHigh: 0.35,
      glow: [1.0, 0.92, 0.8], glowK: 0.08, glowExp: 40, haloCol: [1.0, 0.95, 0.88], halo: 0.1, haloExp: 900,
      sun: [1.0, 0.97, 0.92], corona: 0.5, coronaExp: 5000, disc: 5.0, discExp: 60000,
    },
    clouds: null,
  },
  light: { sun: CIUDAD2 ? 0xfdf8f0 : 0xfff2e2, sunI: 3.0, hemiSky: CIUDAD2 ? 0x7d8590 : 0x8a8578, hemiGround: 0x2a2724, hemiI: 0.35, env: 0.4 },
  grade: { tint: CIUDAD2 ? [0.99, 1.0, 1.02] : [1.02, 1.0, 0.97], vignette: 0.45, grain: 0.035, contrast: 0.3 },
  // agujas de la colonia de los anillos: ancladas a fragmentos, flotando sobre y bajo la lámina; ventanas, balizas, haces
  skyline: CIUDAD2 ? null : { n: 20,   // con ?ciudad2 las agujas genéricas dejan sitio al astillero (cassini_astillero.js)
   near: 2600, far: 10000, sunBias: 0.35, h: [200, 650], drop: 1600, lift: 2600, free: true, color: 0x4c4842, rough: 0.6, metal: 0.55, lamp: 0xffa040, seed: 37,
    windows: { color: 0xffc078, density: 0.18, k: 2.2 }, streak: [0.62, 0.6, 0.56], blink: true },   // el haz es solo de BELIAL
  paint: {
    edge: [1.0, 0.86, 0.6], chev: [0.95, 0.55, 0.2], lane: [0.88, 0.86, 0.82],
    kerbA: [0.92, 0.9, 0.86], kerbB: [0.85, 0.62, 0.3], edgeGlow: 0.45, chevGlow: 0.3, kerbGlow: 0.15,
    buoy: 0xffb45a, guide: 0xffe2b0,
  },
  structures: { dark: 0x1f1f20, pale: 0xc9c6bf, lamp: 0xffd9a0, ivory: 0xfff4e4 },
  pad: 0x1f1f20,
});

// Fase 09·B: ENCELADUS, polo sur de Encélado (sistema de Saturno). Trazado con la silueta de Japón: mitad sobre el hielo,
// mitad bajo la corteza, en tubos blancos y en vuelo libre entre tres bandas de luz (enceladus.js)
CIRCUITS.push({
  id: 'enceladus',
  name: 'ENCELADUS',
  sub: L('Saturno · polo sur de Encélado', 'Saturn · Enceladus south pole'),
  blurb: L('Encélado · sobre las rayas de tigre y bajo la corteza · tubos blancos, galerías en el vacío y vuelo libre entre bandas de luz', 'Enceladus · over the tiger stripes and below the crust · white tubes, galleries in the void and free flight between light bands'),
  unlockAfter: 'cassini',
  generated: 'enceladus',
  music: 'observatory',
  motes: false,
  inSectorOrder: false,
  hoverMax: 7,
  far: 950000,
  rockets: false,
  sunFrom: 'enceladus',
  atmosphere: {
    sunDir: new THREE.Vector3(-0.66, 0.15, -0.74).normalize(),
    baseDensity: 0.000004, heightDensity: 0.00002, heightFalloff: 0.02, fogMax: 0.97,
    exposure: 0.95, saturation: 1.0, redKeep: 0.9,
    bloom: { strength: 0.6, radius: 0.6, threshold: 0.78 },
    sky: {
      horizon: [0.006, 0.014, 0.02], zenith: [0.001, 0.0015, 0.003], below: [0.004, 0.01, 0.015], zLow: -0.05, zHigh: 0.4,
      glow: [0.9, 0.95, 1.0], glowK: 0.05, glowExp: 30, haloCol: [1.0, 0.95, 0.9], halo: 0.12, haloExp: 600,
      sun: [1.0, 0.97, 0.93], corona: 0.5, coronaExp: 4000, disc: 5.0, discExp: 60000,
    },
    clouds: null,
  },
  light: { sun: 0xfff4ea, sunI: 3.0, hemiSky: 0x3f7590, hemiGround: 0x0e2230, hemiI: 0.42, env: 0.35 },
  grade: { tint: [0.98, 1.0, 1.03], vignette: 0.5, grain: 0.04, contrast: 0.32 },
  paint: {
    edge: [0.9, 0.97, 1.0], chev: [0.45, 0.85, 1.0], lane: [0.88, 0.92, 0.95],
    kerbA: [0.92, 0.95, 0.97], kerbB: [1.0, 0.45, 0.2], edgeGlow: 0.55, chevGlow: 0.45, kerbGlow: 0.2,
    buoy: 0x7fdcff, guide: 0xd8f4ff,
  },
  structures: { dark: 0x15191c, pale: 0xd9dcdc, lamp: 0xbfeaff, ivory: 0xf4fbff },
  pad: 0x15191c,
});

// Séptima fase: TIPHARES, Venus, plataformas flotantes sobre el mar de nubes alrededor de la ciudadela
// (trazado inspirado en el autódromo Oscar y Juan Gálvez; tiphares.js)
CIRCUITS.push({
  id: 'tiphares',
  name: 'TIPHARES',
  sub: L('Venus · ciudadela del loto', 'Venus · lotus citadel'),
  blurb: L('Venus · plataformas flotantes sobre el mar de nubes · la ciudadela Tiphares en el corazón del trazado', 'Venus · floating platforms over the cloud sea · the Tiphares citadel at the heart of the course'),
  unlockAfter: 'cassini',
  generated: 'tiphares',
  wet: { k: 0.6 },                 // mundo polvoriento: asfalto menos pulido
  music: 'observatory',
  inSectorOrder: false,
  hoverMax: 6,
  far: 200000,
  rockets: false,
  sunFrom: 'tiphares',
  atmosphere: {
    sunDir: new THREE.Vector3(0.62, 0.11, 0.78).normalize(),
    baseDensity: 0.00009, heightDensity: 0.0003, heightFalloff: 0.0018, fogMax: 0.86,   // bruma de ácido en capas (dic. 2026)
    exposure: 0.74, saturation: 1.05, redKeep: 0.85,
    bloom: { strength: 0.55, radius: 0.7, threshold: 0.8 },
    sky: {
      horizon: [1.0, 0.6, 0.32], zenith: [0.5, 0.3, 0.2], below: [0.82, 0.48, 0.32], zLow: -0.05, zHigh: 0.55,   // ámbar ácido (antes rosa lavanda)
      glow: [1.0, 0.7, 0.38], glowK: 0.42, glowExp: 6,
      haloCol: [1.0, 0.86, 0.6], halo: 0.4, haloExp: 120,
      sun: [1.0, 0.92, 0.75], corona: 0.6, coronaExp: 1500, disc: 3.0, discExp: 30000,
      bow: { deg: 42, w: 2.4, k: 0.13 },   // arco de color en la bruma, frente al sol (Venus Express vio una gloria en 2014)
    },
    clouds: { scale: 1.1, cover: 0.55, opacity: 0.75, light: [1.0, 0.76, 0.52], shadow: [0.62, 0.4, 0.32] },
  },
  // (sin la corona lejana: a más de ~3 km la bruma las dejaba en recortes planos que no se entendían)
  // aerostatos de la colonia: torres-colmena colgadas de globos, comidas por el ácido, con ventanas en barrido
  // (señal GENS), balizas rojas, láseres de navegación y un solo haz cian como acento (dic. 2026, mood board)
  skyline: { n: 30, near: 450, far: 2600, sunBias: 0.55, h: [300, 1100], drop: 800, color: 0x5e3a34, rough: 0.85, lamp: 0xff4a24, seed: 19,
    windows: { color: 0xffb064, density: 0.34, k: 3.2 }, streak: [0.55, 0.62, 0.4], blink: true,
    float: { color: 0x9a7066, k: 0.45 }, beam: { n: 3, color: 0x58e2ff, len: 6000 }, lasers: { n: 9, color: 0xff2a14 } },
  light: { sun: 0xffc896, sunI: 2.8, hemiSky: 0xf0b080, hemiGround: 0x7a4a3a, hemiI: 1.0, env: 0.75 },
  grade: { tint: [1.06, 0.98, 0.88], vignette: 0.46, grain: 0.03, contrast: 0.36 },
  paint: {
    edge: [1.0, 0.82, 0.55], chev: [0.95, 0.55, 0.35], lane: [0.95, 0.9, 0.85],
    kerbA: [0.96, 0.93, 0.88], kerbB: [0.85, 0.62, 0.35], edgeGlow: 0.45, chevGlow: 0.3, kerbGlow: 0.15,
    buoy: 0xffb070, guide: 0xffe0b8,
  },
  structures: { dark: 0xe9e0d4, pale: 0xd9a75e, lamp: 0xffd6a0, ivory: 0xfff4e4 },
  pad: 0xe9e0d4,
});

// Octava fase: EUROPA, noche sobre el hielo con Júpiter llenando el cielo; simas con la ciudad azul y anillos
// que reparan, recargan cohetes y dan boost (trazado de archivo; europa.js)
CIRCUITS.push({
  id: 'europa',
  name: 'EUROPA',
  sub: L('Júpiter · luna de hielo', 'Jupiter · ice moon'),
  blurb: L('Europa · noche sobre el hielo bajo Júpiter · simas azules y anillos que reparan, recargan y empujan', 'Europa · night on the ice beneath Jupiter · blue chasms and rings that repair, recharge and push'),
  unlockAfter: 'tiphares',
  generated: 'europa',
  wet: { lift: 1.6, sheen: [0.6, 0.8, 1.05] },   // asfalto oscuro: más realce del gris
  music: 'horizon',
  inSectorOrder: false,
  hoverMax: 6,
  far: 400000,
  rockets: false,
  sunFrom: 'europa',
  atmosphere: {
    sunDir: new THREE.Vector3(0.8, 0.32, -0.6).normalize(),
    baseDensity: 0.000014, heightDensity: 0.00008, heightFalloff: 0.004, fogMax: 0.7,
    exposure: 1.0, saturation: 0.95, redKeep: 0.8,
    bloom: { strength: 0.55, radius: 0.55, threshold: 0.86 },
    sky: {
      horizon: [0.035, 0.045, 0.07], zenith: [0.002, 0.003, 0.007], below: [0.03, 0.04, 0.06], zLow: -0.05, zHigh: 0.3,
      glow: [0.55, 0.45, 0.34], glowK: 0.05, glowExp: 6, haloCol: [0.6, 0.5, 0.4], halo: 0.0, haloExp: 400,
      sun: [1.0, 0.95, 0.88], corona: 0.0, coronaExp: 5000, disc: 0.0, discExp: 60000,
    },
    clouds: null,
  },
  light: { sun: 0xfff0e2, sunI: 2.2, hemiSky: 0x40587e, hemiGround: 0x1c2638, hemiI: 0.4, env: 0.5 },   // prueba visual: luz principal dura, relleno bajo (antes sunI 1.15 · hemiI 0.75)
  grade: { tint: [0.98, 1.0, 1.04], vignette: 0.48, grain: 0.035, contrast: 0.3 },
  paint: {
    edge: [0.45, 0.85, 1.0], chev: [0.3, 0.75, 1.0], lane: [0.85, 0.9, 0.95],
    kerbA: [0.92, 0.95, 0.98], kerbB: [0.25, 0.65, 0.95], edgeGlow: 0.6, chevGlow: 0.4, kerbGlow: 0.2,
    buoy: 0x5fd8ff, guide: 0xbfeaff,
  },
  structures: { dark: 0x2c313a, pale: 0xd6dce4, lamp: 0x9fe4ff, ivory: 0xeef6ff },
  pad: 0x2c313a,
});

// ÍO · LOKI CALDERA: caldera con lago de lava, colonia minera y dos desvíos letales (io.js, IO-LOKI.md)
CIRCUITS.push({
  id: 'io',
  name: 'ÍO · LOKI CALDERA',
  sub: L('Júpiter · caldera de Loki', 'Jupiter · Loki caldera'),
  blurb: L('Ío · lago de lava, colonia minera y dos atajos sin red: caer es quedar fuera', 'Io · lava lake, mining colony and two shortcuts with no safety net: fall and you are out'),
  unlockAfter: 'europa',
  generated: 'io',
  music: 'glacial',              // Glacial Pursuit (Dear, con Gemini)
  inSectorOrder: false,
  hoverMax: 6,
  far: 400000,
  rockets: false,
  fallOff: true,                              // en los desvíos no hay muros: caer a la lava elimina
  sunFrom: 'io',
  // Licencia artística (petición de Dear, dic. 2026): bruma de azufre roja y saturada, un sol enorme y blanco que
  // la quema, y torres de la colonia minera recortadas a contraluz (skyline.js). Antes, sin niebla.
  atmosphere: {
    sunDir: new THREE.Vector3(-0.4, 0.5, 0.75).normalize(),
    baseDensity: 0.00007, heightDensity: 0.00006, heightFalloff: 0.0009, fogMax: 0.8,
    exposure: 0.9, saturation: 1.0, redKeep: 0.95,
    bloom: { strength: 0.6, radius: 0.7, threshold: 0.82 },
    sky: {
      horizon: [0.62, 0.2, 0.07], zenith: [0.06, 0.02, 0.015], below: [0.3, 0.08, 0.025], zLow: -0.05, zHigh: 0.45,
      glowMix: { color: [1.0, 0.5, 0.2], exp: 2, k: 0.55 },
      glow: [1.0, 0.45, 0.15], glowK: 0.4, glowExp: 5,
      haloCol: [1.0, 0.92, 0.82], halo: 0.55, haloExp: 40,
      sun: [0.92, 1.0, 0.98], corona: 0.5, coronaExp: 700, disc: 4.0, discExp: 5000,
    },
    clouds: null,
  },
  light: { sun: 0xffe6cc, sunI: 2.3, hemiSky: 0x8a4a2a, hemiGround: 0x5a1c08, hemiI: 0.6, env: 0.5 },
  grade: { tint: [1.06, 0.97, 0.9], vignette: 0.5, grain: 0.04, contrast: 0.3 },
  skyline: { n: 45, near: 500, far: 5000, sunBias: 0.6, h: [450, 1500], color: 0x170c09, lamp: 0xff5a20, seed: 41 },
  paint: {
    edge: [1.0, 0.62, 0.25], chev: [1.0, 0.5, 0.15], lane: [0.95, 0.9, 0.8],
    kerbA: [0.95, 0.9, 0.8], kerbB: [1.0, 0.45, 0.12], edgeGlow: 0.6, chevGlow: 0.45, kerbGlow: 0.2,
    buoy: 0xff8a3c, guide: 0xffd2a0,
  },
  structures: { dark: 0x2a2320, pale: 0xb8a48c, lamp: 0xffa040, ivory: 0xfff0dc },
  pad: 0x2a2320,
});

// Novena fase: MIRANDA, luna de Urano. Todo sobre el terreno, al borde de Verona Rupes, con Urano al fondo
// (trazado de archivo en ocho: el cruce es un gran puente en arco con el anillo de recuperación; miranda.js)
CIRCUITS.push({
  id: 'miranda',
  name: 'MIRANDA',
  sub: L('Urano · Verona Rupes', 'Uranus · Verona Rupes'),
  blurb: L('Miranda · al borde de Verona Rupes, el acantilado más alto del sistema solar · Urano llena el cielo', 'Miranda · on the edge of Verona Rupes, the highest cliff in the Solar System · Uranus fills the sky'),
  unlockAfter: 'europa',
  generated: 'miranda',
  music: 'observatory',
  motes: false,
  inSectorOrder: false,
  hoverMax: 6,
  far: 400000,
  rockets: false,
  sunFrom: 'miranda',
  atmosphere: {
    sunDir: new THREE.Vector3(-0.5, 0.45, 0.7).normalize(),
    baseDensity: 0.000006, heightDensity: 0.00003, heightFalloff: 0.002, fogMax: 0.45,
    exposure: 1.0, saturation: 0.9, redKeep: 0.9,
    bloom: { strength: 0.45, radius: 0.5, threshold: 0.88 },
    sky: {
      horizon: [0.01, 0.013, 0.015], zenith: [0.001, 0.0015, 0.002], below: [0.01, 0.012, 0.014], zLow: -0.05, zHigh: 0.25,
      glow: [0.35, 0.55, 0.6], glowK: 0.06, glowExp: 10, haloCol: [0.8, 0.95, 1.0], halo: 0.12, haloExp: 300,
      sun: [1.0, 0.98, 0.95], corona: 0.25, coronaExp: 9000, disc: 6.0, discExp: 160000,
    },
    clouds: null,
  },
  light: { sun: 0xf2fbff, sunI: 2.1, hemiSky: 0x3e5664, hemiGround: 0x151c22, hemiI: 0.75, env: 0.3 },
  grade: { tint: [0.94, 1.0, 1.04], vignette: 0.52, grain: 0.04, contrast: 0.36 },
  paint: {
    edge: [0.45, 0.85, 1.0], chev: [1.0, 0.6, 0.2], lane: [0.85, 0.9, 0.95],
    kerbA: [0.92, 0.94, 0.96], kerbB: [1.0, 0.55, 0.2], edgeGlow: 0.6, chevGlow: 0.4, kerbGlow: 0.2,
    buoy: 0x5fd8ff, guide: 0xbfeaff,
  },
  structures: { dark: 0x2c2f33, pale: 0xc8ccd0, lamp: 0xffe8c8, ivory: 0xeef2f4 },
  pad: 0x2c2f33,
});

// Fase 04: CALORIS, Mercurio. Sale del fondo de un pozo abierto al sol en la cuenca Caloris y corre el resto de la vuelta
// por galerías industriales enterradas, brutalistas y casi a oscuras; obstáculos con daño (trazado de archivo invertido; mercury.js)
CIRCUITS.push({
  id: 'caloris',
  name: 'CALORIS',
  sub: L('Mercurio · cuenca Caloris', 'Mercury · Caloris basin'),
  blurb: L('Mercurio · del pozo al sol a las galerías sin fin · columnas y prensas que cuestan blindaje', 'Mercury · from the sunlit shaft into endless galleries · columns and presses that cost armor'),
  generated: 'mercury',
  // aviso antes de la salida (main.js, endIntro): es la cuarta fase y la primera que castiga de verdad los choques
  warn: [L('Fase de dificultad alta', 'High-difficulty stage'), L('Columnas y prensas cuestan blindaje', 'Columns and presses cost armour')],
  wet: { k: 0.5 },                 // mundo polvoriento: asfalto menos pulido
  music: 'theorbo',              // Theorbo in Motion (Dear, con Gemini)
  motes: false,
  inSectorOrder: false,
  hoverMax: 6,
  far: 8.5e6,
  rockets: false,
  sunFrom: 'mercury',
  dimSun: 0.97,                    // bajo tierra el sol no llega: la sombra del techo solo cubre unos metros alrededor de la nave
  deckInTunnel: true,              // relieve del tablero también en las galerías
  atmosphere: {
    sunDir: new THREE.Vector3(0.42, 0.78, -0.46).normalize(),
    baseDensity: 0.00002, heightDensity: 0.00012, heightFalloff: 0.007, fogMax: 0.9,
    exposure: 0.95, saturation: CIUDAD2 ? 0.86 : 0.6, redKeep: 0.8,
    bloom: { strength: 0.6, radius: 0.62, threshold: 0.8 },
    sky: {
      horizon: [0.05, 0.048, 0.045], zenith: [0.0012, 0.0012, 0.0014], below: [0.04, 0.038, 0.036], zLow: -0.04, zHigh: 0.07,
      glow: [1.0, 0.78, 0.5], glowK: 0.02, glowExp: 8, haloCol: [1.0, 0.8, 0.5], halo: 0.0, haloExp: 400,
      sun: [1.0, 0.9, 0.7], corona: 0.0, coronaExp: 3000, disc: 0.0, discExp: 60000,
    },
    clouds: null,
  },
  light: { sun: 0xfff3e2, sunI: 6.2, hemiSky: 0x8e877c, hemiGround: 0x2a2620, hemiI: 0.5, env: 0.36 },
  openBoost: 0.35,                 // a cielo abierto (pozo e intro) la exposición sube: el planeta está quemado por el sol
  grade: { tint: [1.03, 1.0, 0.96], vignette: 0.52, grain: 0.05, contrast: 0.36 },
  paint: {
    edge: [1.0, 0.86, 0.62], chev: [1.0, 0.48, 0.12], lane: [0.88, 0.86, 0.82],
    kerbA: [0.92, 0.9, 0.86], kerbB: [1.0, 0.48, 0.12], edgeGlow: 0.55, chevGlow: 0.4, kerbGlow: 0.2,
    buoy: 0xff8a2a, guide: 0xffd6a0,
  },
  structures: { dark: 0x1e1f21, pale: 0xb9b6ae, lamp: 0xffa040, ivory: 0xfff2e2 },
  pad: 0x1e1f21,
});

// Fase 12: TRITON CHASM, Tritón (sistema de Neptuno). Superficie de terreno «cantalupo», descenso por una sima en la corteza
// de hielo de agua, túnel técnico y rampa a 55° que sale al cielo; Neptuno domina la recta final (trazado propio; triton.js)
CIRCUITS.push({
  id: 'triton',
  name: 'TRITON CHASM',
  sub: L('Neptuno · Tritón', 'Neptune · Triton'),
  blurb: L('Tritón · terreno cantalupo, la sima en la corteza de hielo y una rampa a 55° al cielo · Neptuno sobre la recta final', 'Triton · cantaloupe terrain, the chasm in the ice crust and a 55° ramp to the sky · Neptune over the final straight'),
  generated: 'triton',
  music: 'horizon',
  motes: false,
  inSectorOrder: false,
  hoverMax: 9,                     // gravedad de 0,079 g: en las crestas se despega mucho más
  slopeG: 0.55,                    // la pendiente pesa menos (baja gravedad + antigravedad)
  far: 8e6,
  rockets: false,
  sunFrom: 'triton',
  wallGrip: { slope: 0.66, v: 92 },  // THE LAUNCH: por debajo de ~330 km/h el imán no sujeta en la rampa
  dimSun: 0.95,
  deckInTunnel: true,
  atmosphere: {
    sunDir: new THREE.Vector3(0.38, 0.4, 0.83).normalize(),
    // bruma de altura: casi nada en la superficie, muy densa en la sima (lo lejano se aclara)
    baseDensity: CIUDAD2 ? 0.00017 : 0.000005, heightDensity: CIUDAD2 ? 0.000021 : 0.00006, heightFalloff: 0.0085, fogMax: 0.96,
    exposure: 1.0, saturation: 0.85, redKeep: CIUDAD2 ? 1 : 0.9,
    bloom: { strength: 0.55, radius: 0.6, threshold: 0.82 },
    sky: {
      horizon: [0.2, 0.26, 0.34], zenith: [0.0015, 0.002, 0.004], below: [0.17, 0.22, 0.29], zLow: -0.03, zHigh: 0.05,
      glow: [0.8, 0.88, 1.0], glowK: 0.03, glowExp: 20, haloCol: [0.9, 0.95, 1.0], halo: 0.05, haloExp: 2000,
      sun: [1.0, 0.98, 0.95], corona: 0.25, coronaExp: 20000, disc: 6.0, discExp: 400000,
      // CIUDAD2 (Dear, 17 dic. 2026): hielo en llamas. Cielo plomizo verdoso, bruma clara en el horizonte y techo de humo
      ...(CIUDAD2 ? { horizon: [0.255, 0.335, 0.345], zenith: [0.024, 0.034, 0.037], below: [0.17, 0.225, 0.235], zLow: -0.03, zHigh: 0.42, glow: [1.0, 0.82, 0.62], glowK: 0.05, glowExp: 10, haloCol: [1.0, 0.86, 0.66], halo: 0.22, haloExp: 900, disc: 2.0, corona: 0.4, coronaExp: 9000 } : {}),
    },
    clouds: CIUDAD2 ? { scale: 0.55, cover: 0.4, opacity: 0.9, light: [0.105, 0.14, 0.148], shadow: [0.018, 0.025, 0.028] } : null,
    ...(CIUDAD2 ? { capa: 2600, stars: 1 } : {}),
  },
  ...(CIUDAD2 ? { introHigh: 900 } : {}),
  light: CIUDAD2 ? { sun: 0xe9efe9, sunI: 1.75, hemiSky: 0x86a3a8, hemiGround: 0x2c3436, hemiI: 0.95, env: 0.42 } : { sun: 0xe8eeff, sunI: 2.4, hemiSky: 0x5a7ab8, hemiGround: 0x262a32, hemiI: 0.6, env: 0.42 },
  grade: { tint: CIUDAD2 ? [0.95, 1.01, 1.0] : [0.97, 1.0, 1.04], vignette: 0.5, grain: 0.04, contrast: 0.32 },
  paint: {
    edge: [0.6, 0.85, 1.0], chev: [0.35, 0.7, 1.0], lane: [0.88, 0.92, 0.95],
    kerbA: [0.92, 0.95, 0.98], kerbB: [0.3, 0.62, 1.0], edgeGlow: 0.6, chevGlow: 0.45, kerbGlow: 0.2,
    buoy: 0x5fb4ff, guide: 0xcfe8ff,
  },
  structures: { dark: 0x1e2228, pale: 0xb8c4cc, lamp: 0x7fc4ff, ivory: 0xf0f6ff },
  pad: 0x1e2228,
});

// Fase 13: VIRGIL-CTHULHU ABYSS, Plutón (Belton Regio). Fosa Virgil, minas colosales casi a oscuras bajo ella, cráter Elliot
// con pico central y rampa a 52° de vuelta a la superficie; Caronte en el cielo (trazado propio; pluto.js)
CIRCUITS.push({
  id: 'pluto',
  name: 'VIRGIL-CTHULHU ABYSS',
  sub: L('Plutón · Belton Regio', 'Pluto · Belton Regio'),
  blurb: L('Plutón · la fosa Virgil, minas colosales a oscuras y el cráter Elliot · Caronte sobre la recta', 'Pluto · Virgil Fossae, colossal dark mines and Elliot crater · Charon over the straight'),
  generated: 'pluto',
  music: 'ninth',                 // Beneath the Ninth (Dear)
  maxAmmo: 9,                      // cohetes acumulables hasta 9: más conflagración
  mega: false,                     // circuito de lucha: sin esfera azul de mega turbo
  motes: false,
  inSectorOrder: false,
  hoverMax: 9,
  slopeG: 0.5,                     // 0,06 g
  far: 8e5,
  rockets: false,
  sunFrom: 'pluto',
  wallGrip: { slope: 0.66, v: 92 },
  dimSun: 0.98,
  deckInTunnel: true,
  headlight: true,                 // en las minas la luz de la nave es la que deja ver el trazado
  atmosphere: {
    sunDir: new THREE.Vector3(0.45, 0.36, 0.82).normalize(),
    baseDensity: 0.0000008, heightDensity: 0.00004, heightFalloff: 0.008, fogMax: 0.94,
    exposure: 1.0, saturation: 1.0, redKeep: 1.0,
    bloom: { strength: 0.6, radius: 0.6, threshold: 0.8 },
    sky: {
      horizon: [0.07, 0.075, 0.1], zenith: [0.0015, 0.0015, 0.003], below: [0.06, 0.055, 0.07], zLow: -0.03, zHigh: 0.05,
      glow: [0.8, 0.85, 1.0], glowK: 0.0, glowExp: 20, haloCol: [0.9, 0.95, 1.0], halo: 0.0, haloExp: 2000,
      sun: [1.0, 0.98, 0.95], corona: 0.0, coronaExp: 20000, disc: 0.0, discExp: 400000,
    },
    clouds: null,
  },
  light: { sun: 0xfff0e4, sunI: 2.6, hemiSky: 0x6a5a6a, hemiGround: 0x2a1410, hemiI: 0.45, env: 0.36 },
  grade: { tint: [1.03, 0.99, 0.98], vignette: 0.55, grain: 0.05, contrast: 0.34 },
  paint: {
    edge: [1.0, 0.7, 0.4], chev: [1.0, 0.45, 0.15], lane: [0.9, 0.86, 0.82],
    kerbA: [0.92, 0.9, 0.86], kerbB: [1.0, 0.42, 0.15], edgeGlow: 0.7, chevGlow: 0.5, kerbGlow: 0.25,
    buoy: 0xff7a2a, guide: 0xffd2a0,
  },
  structures: { dark: 0x221d1c, pale: 0xc9bdb2, lamp: 0xffa040, ivory: 0xfff0e2 },
  pad: 0x221d1c,
});

// Fase 12: HELIÓPOLIS (id interno 'helix'), hábitat toroidal en rotación en órbita de Ganímedes (prototipo HELIX 06 de Dear; helix.js).
// Metrópoli en la cara interior del anillo, viaducto que cruza la ciudad y loop de 360° hacia el eje del tubo.
// Paleta de Dear: #211C28 · #713D50 · #958B9E · #D4C2AE · #F2BA65 (sombras berenjena, burdeos, lavanda mineral,
// champán y ámbar dorado).
CIRCUITS.push({
  id: 'helix',
  name: 'HELIOPOLIS',
  sub: L('Júpiter · Ganímedes · circuito Helix', 'Jupiter · Ganymede · Helix circuit'),
  blurb: L('Ganímedes · Heliópolis, metrópoli dentro de un anillo que gira · circuito Helix: viaducto entre rascacielos y loop de 360°', 'Ganymede · Heliopolis, a metropolis inside a spinning ring · Helix circuit: viaduct between towers and a 360° loop'),
  generated: 'helix',
  music: 'ironrim',             // Beneath the Iron Rim (Dear, con Gemini)
  inSectorOrder: false,
  hoverMax: 6,
  far: 60000,
  rockets: true,
  sunFrom: 'helix',
  camTrackUp: true, dof: { race: [750, 3600, 2.2], intro: [700, 3300, 3.2] },                // en el loop la cámara sigue la vertical del tablero
  motes: true,
  atmosphere: {
    sunDir: new THREE.Vector3(-0.84, 0.49, 0.28).normalize(),
    baseDensity: 0.000022, heightDensity: 0.0, heightFalloff: 0.002, fogMax: 0.45,
    exposure: 1.0, saturation: 1.1, redKeep: 1,
    bloom: { strength: 0.54, radius: 0.7, threshold: 0.86 },
    sky: {
      horizon: [0.016, 0.012, 0.022], zenith: [0.004, 0.004, 0.008], below: [0.014, 0.01, 0.018], zLow: -0.4, zHigh: 0.6,
      glow: [0.95, 0.73, 0.4], glowK: 0.05, glowExp: 8, haloCol: [0.95, 0.76, 0.55], halo: 0.04, haloExp: 60,
      sun: [1.0, 0.9, 0.75], corona: 0.0, coronaExp: 2400, disc: 0.0, discExp: 60000,
    },
    stars: 0,
    clouds: null,
  },
  light: { sun: 0xffdcae, sunI: 3.0, hemiSky: 0x958b9e, hemiGround: 0x3a2430, hemiI: 0.55, env: 0.55 },
  grade: { tint: [1.07, 1.0, 0.94], vignette: 0.42, grain: 0.045, contrast: 0.3 },
  paint: {
    edge: [0.95, 0.73, 0.4], chev: [0.8, 0.34, 0.42], lane: [0.88, 0.82, 0.74],
    kerbA: [0.83, 0.76, 0.68], kerbB: [0.6, 0.26, 0.34], edgeGlow: 0.55, chevGlow: 0.35, kerbGlow: 0.2,
    buoy: 0xf2ba65, guide: 0xffe2b8,
  },
  structures: { dark: 0x211c28, pale: 0xd4c2ae, lamp: 0xf2ba65, ivory: 0xf2ebe0 },
  pad: 0x211c28,
});

// ── Orden del campeonato (Solar Map): cada circuito se desbloquea al terminar el anterior ──
const ORDER = ['arcadia', 'saturn', 'tiphares', 'caloris', 'itaka', 'olympus', 'tharsis', 'phobos', 'ceres', 'europa', 'io', 'helix', 'cassini', 'enceladus', 'miranda', 'triton', 'pluto'];
CIRCUITS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
CIRCUITS.forEach((c, i) => {
  c.unlockAfter = i ? CIRCUITS[i - 1].id : undefined;
  const nd = NODES.find((n) => n.circuits.includes(c.id));
  c.mapNode = nd;
  c.lore = CIRCUIT_LORE[c.id];
  c.num = String(i + 1).padStart(2, '0');   // número de fase 01–16 (el nodo del mapa puede agrupar dos)
  c.cards = [`${c.num} · ${nd.system}`, c.name];
});

export const circuitById = (id) => CIRCUITS.find((c) => c.id === id) || CIRCUITS[0];
export { hex };
