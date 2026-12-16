// Atlas del piloto: lo que una piloto de SARUS anotaría de cada lugar donde corre. Se abre por capas:
//   1 · terminar la fase (sin ser eliminada): ficha del astro y dato estrella
//   2 · podio (1.º–3.º): la sonda que lo visitó de verdad
//   3 · victoria: la bitácora de la piloto
// Cifras de planetas: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov). Lunas: páginas de NASA Science.
// Progreso solo en este navegador (localStorage 'sarus-atlas'), sin cuentas ni datos personales.
import { L as tr, EN } from './i18n.js';
import { mountHolo, mountShipHolo } from './holo.js';
import { SHIP_LORE } from './lore.js';
import { LOGOS } from '../shipyard/logos.js';
import { mountEmblem, EMB } from './emblems.js';

const C_KMS = 299792.458;
// d: distancia media al Sol (millones de km) · D: diámetro (km) · g: gravedad (m/s²) · day: día solar (h) · T: temperatura media (°C)
const B = {
  moon: { es: 'Luna', en: 'Moon', kind: ['Satélite de la Tierra', "Earth's moon"], d: 149.6, D: 3475, g: 1.62, day: 708.7, T: -20 },
  earth: { es: 'Tierra', en: 'Earth', kind: ['Planeta rocoso', 'Rocky planet'], d: 149.6, D: 12756, g: 9.8, day: 24, T: 15 },
  mars: { es: 'Marte', en: 'Mars', kind: ['Planeta rocoso', 'Rocky planet'], d: 228.0, D: 6792, g: 3.7, day: 24.7, T: -65 },
  cislunar: { es: 'Órbita cislunar', en: 'Cislunar orbit', kind: ['Entre la Tierra y la Luna', 'Between Earth and Moon'] },
  phobos: { es: 'Fobos', en: 'Phobos', kind: ['Luna de Marte', 'Moon of Mars'], d: 228.0, D: 22.5, g: 0.0057, day: 7.65, T: -40 },
  ceres: { es: 'Ceres', en: 'Ceres', kind: ['Planeta enano', 'Dwarf planet'], d: 413.7, D: 939, g: 0.28, day: 9.07, T: -105 },
  saturn: { es: 'Saturno', en: 'Saturn', kind: ['Gigante gaseoso', 'Gas giant'], d: 1432.0, D: 120536, g: 9.0, day: 10.7, T: -140 },
  enceladus: { es: 'Encélado', en: 'Enceladus', kind: ['Luna de Saturno', 'Moon of Saturn'], d: 1432.0, D: 504, g: 0.113, day: 32.9, T: -198 },
  venus: { es: 'Venus', en: 'Venus', kind: ['Planeta rocoso', 'Rocky planet'], d: 108.2, D: 12104, g: 8.9, day: 2802, T: 464 },
  ganymede: { es: 'Ganímedes', en: 'Ganymede', kind: ['Luna de Júpiter', 'Moon of Jupiter'], d: 778.5, D: 5268, g: 1.43, day: 171.7, T: -163 },
  europa: { es: 'Europa', en: 'Europa', kind: ['Luna de Júpiter', 'Moon of Jupiter'], d: 778.5, D: 3122, g: 1.31, day: 85.2, T: -160 },
  io: { es: 'Ío', en: 'Io', kind: ['Luna de Júpiter', 'Moon of Jupiter'], d: 778.5, D: 3643, g: 1.8, day: 42.5, T: -130 },
  miranda: { es: 'Miranda', en: 'Miranda', kind: ['Luna de Urano', 'Moon of Uranus'], d: 2867.0, D: 472, g: 0.079, day: 33.9, T: -187 },
  mercury: { es: 'Mercurio', en: 'Mercury', kind: ['Planeta rocoso', 'Rocky planet'], d: 57.9, D: 4879, g: 3.7, day: 4222.6, T: 167 },
  triton: { es: 'Tritón', en: 'Triton', kind: ['Luna de Neptuno', 'Moon of Neptune'], d: 4515.0, D: 2707, g: 0.78, day: 141.0, T: -235 },
  pluto: { es: 'Plutón', en: 'Pluto', kind: ['Planeta enano', 'Dwarf planet'], d: 5906.4, D: 2376, g: 0.62, day: 153.3, T: -225 },
};

// por fase: astro, dato estrella, sonda, bitácora (es / en)
export const ATLAS = {
  saturn: { b: 'moon',
    star: ['La luz que sale de la Tierra tarda 1,3 segundos en llegar a la Luna, a 384.400 km.', 'Light leaving Earth takes 1.3 seconds to reach the Moon, 384,400 km away.'],
    probe: ['Apolo 11 (1969): las primeras personas en caminar sobre otro mundo.', 'Apollo 11 (1969): the first people to walk on another world.'],
    log: ['Aquí un salto dura casi seis veces más que en casa. La nave flota más de lo que esperas: aprende a caer.', 'A jump lasts almost six times longer here than at home. The ship floats more than you expect: learn to fall.'] },
  arcadia: { b: 'earth',
    star: ['Una unidad astronómica (UA) son 149,6 millones de km, la distancia media de la Tierra al Sol. La luz la recorre en 8 min 19 s.', 'One astronomical unit (AU) is 149.6 million km, the mean Earth–Sun distance. Light covers it in 8 min 19 s.'],
    probe: ['Todas las sondas de este atlas despegaron desde aquí.', 'Every probe in this atlas launched from here.'],
    log: ['La única fase con mar abierto y aire que se puede respirar. Todo lo demás del atlas se mide con esta regla.', 'The only phase with open sea and breathable air. Everything else in the atlas is measured against it.'] },
  olympus: { b: 'mars',
    star: ['Olympus Mons se alza unos 22 km, casi tres veces el Everest. Su base mide unos 600 km de ancho.', 'Olympus Mons rises about 22 km, nearly three times Everest. Its base is about 600 km across.'],
    probe: ['Mariner 9 (1971) fue la primera nave en orbitar otro planeta y fotografió Olympus Mons.', 'Mariner 9 (1971) was the first craft to orbit another planet, and it photographed Olympus Mons.'],
    log: ['Con 0,38 g los saltos se alargan y el aire, muy fino, apenas frena. En la bajada del volcán hay que tocar freno antes de lo que pide el cuerpo.', 'At 0.38 g jumps stretch out and the thin air barely slows you. On the descent, brake earlier than your body asks.'] },
  itaka: { b: 'cislunar',
    star: ['Entre la Tierra y la Luna hay puntos de equilibrio, los puntos de Lagrange, donde una estación se mantiene con muy poco combustible.', 'Between Earth and Moon there are balance points, the Lagrange points, where a station can hold position on very little fuel.'],
    probe: ['El telescopio James Webb trabaja desde otro punto de Lagrange, el L2 Sol–Tierra, a 1,5 millones de km de casa.', 'The James Webb telescope works from another Lagrange point, Sun–Earth L2, 1.5 million km from home.'],
    log: ['La sede de SARUS. Desde la cúpula se ven a la vez la Tierra entera y la Luna: todo el campeonato empieza a una distancia que la luz cruza en poco más de un segundo.', 'SARUS headquarters. From the dome you see the whole Earth and the Moon at once: the championship starts at a distance light crosses in just over a second.'] },
  tharsis: { b: 'mars',
    star: ['Valles Marineris, al este de Tharsis, mide unos 4.000 km: casi la distancia de Lisboa a Moscú.', 'Valles Marineris, east of Tharsis, is about 4,000 km long: almost the distance from Lisbon to Moscow.'],
    probe: ['Viking 1 y 2 (1976) cartografiaron Tharsis desde órbita y se posaron en la superficie.', 'Viking 1 and 2 (1976) mapped Tharsis from orbit and landed on the surface.'],
    log: ['El polvo de Tharsis es más fino que la harina. Se mete en las juntas, en los filtros y en la memoria.', 'Tharsis dust is finer than flour. It gets into joints, filters and memory.'] },
  phobos: { b: 'phobos',
    star: ['Fobos da tres vueltas a Marte cada día y se acerca unos 2 m por siglo: dentro de unos 50 millones de años se romperá o caerá.', 'Phobos circles Mars three times a day and creeps about 2 m closer each century: in some 50 million years it will break up or crash.'],
    probe: ['Mars Express (ESA) ha pasado varias veces a pocos cientos de kilómetros de Fobos.', 'Mars Express (ESA) has flown within a few hundred kilometres of Phobos several times.'],
    log: ['Con una gravedad mil veces menor que la de casa, aquí lo difícil no es despegar: es quedarse.', 'With gravity a thousand times weaker than at home, the hard part here is not taking off: it is staying down.'] },
  ceres: { b: 'ceres',
    star: ['Ceres es el mayor objeto del cinturón de asteroides y reúne alrededor de un cuarto de su masa.', 'Ceres is the largest object in the asteroid belt and holds about a quarter of its mass.'],
    probe: ['Dawn (2015) fue la primera nave en orbitar un planeta enano; encontró manchas brillantes de sales en el cráter Occator.', 'Dawn (2015) was the first craft to orbit a dwarf planet; it found bright salt deposits in Occator crater.'],
    log: ['El enjambre parece denso en pantalla, pero entre roca y roca suele haber cientos de kilómetros. Aquí los hemos juntado para correr.', 'The swarm looks dense on screen, but real belt rocks are usually hundreds of kilometres apart. We packed them together to race.'] },
  cassini: { b: 'saturn',
    star: ['Los anillos de Saturno miden unos 280.000 km de ancho y, en muchos tramos, solo decenas de metros de grosor.', "Saturn's rings span about 280,000 km yet in many places are only tens of metres thick."],
    probe: ['Cassini–Huygens (2004–2017) pasó trece años en Saturno y terminó su misión zambulléndose en el planeta.', 'Cassini–Huygens (2004–2017) spent thirteen years at Saturn and ended its mission diving into the planet.'],
    log: ['Saturno es tan ligero para su tamaño que, en una bañera lo bastante grande, flotaría.', 'Saturn is so light for its size that, in a big enough bathtub, it would float.'] },
  enceladus: { b: 'enceladus',
    star: ['Por las «rayas de tigre» del polo sur salen géiseres de agua que alimentan uno de los anillos de Saturno, el anillo E.', 'Water geysers erupt from the south-pole “tiger stripes” and feed one of Saturn’s rings, the E ring.'],
    probe: ['Cassini descubrió los penachos en 2005 y llegó a volar a través de ellos.', 'Cassini discovered the plumes in 2005 and later flew right through them.'],
    log: ['Bajo la corteza hay un océano. Los géiseres son su respiración: si pasas cerca, vuelas dentro de agua de otro mundo.', 'Under the crust lies an ocean. The geysers are its breath: fly close and you pass through another world’s water.'] },
  tiphares: { b: 'venus',
    star: ['Venus gira tan despacio que su rotación sideral (243 días) dura más que su año (225). Entre dos mediodías pasan unos 117 días: su día solar.', 'Venus spins so slowly that its sidereal rotation (243 days) outlasts its year (225). Noon to noon takes about 117 days: its solar day.'],
    probe: ['Magellan (1990–1994) cartografió casi toda la superficie con radar, a través de las nubes.', 'Magellan (1990–1994) mapped almost the whole surface with radar, straight through the clouds.'],
    log: ['Más caliente que Mercurio aunque está el doble de lejos del Sol: sus nubes atrapan el calor. Arriba, donde se puede vivir, de momento solo están la plataforma y nuestra pista; la ciudad llegará después.', 'Hotter than Mercury despite being twice as far from the Sun: its clouds trap the heat. Up where life is possible there is only the platform and our track for now; the city comes later.'] },
  europa: { b: 'europa',
    star: ['Bajo el hielo de Europa hay un océano. Las estimaciones científicas le atribuyen unas dos veces el agua de todos los océanos de la Tierra.', 'Beneath Europa’s ice lies an ocean. Scientific estimates put it at about twice the water of all Earth’s oceans.'],
    probe: ['Galileo (1995–2003) encontró los indicios del océano; Europa Clipper llegará en 2030 para estudiarlo.', 'Galileo (1995–2003) found the first signs of the ocean; Europa Clipper arrives in 2030 to study it.'],
    log: ['El hielo canta bajo la nave. Debajo, a decenas de kilómetros, hay más agua que en casa.', 'The ice sings under the ship. Tens of kilometres below there is more water than at home.'] },
  io: { b: 'io',
    star: ['Ío es el mundo más volcánico conocido. Loki es un lago de lava de unos 200 km de ancho.', 'Io is the most volcanic world known. Loki is a lava lake about 200 km across.'],
    probe: ['Juno pasó a unos 1.500 km de Ío en diciembre de 2023 y en febrero de 2024.', 'Juno flew about 1,500 km above Io in December 2023 and February 2024.'],
    log: ['Júpiter estruja Ío en cada órbita y ese roce lo funde por dentro. El suelo nunca está quieto.', 'Jupiter squeezes Io on every orbit and the friction melts it from inside. The ground is never still.'] },
  helix: { b: 'ganymede',
    star: ['Ganímedes es la luna más grande del sistema solar: 5.268 km de diámetro, más que el planeta Mercurio. Es la única luna con campo magnético propio.', 'Ganymede is the largest moon in the Solar System: 5,268 km across, bigger than the planet Mercury. It is the only moon with its own magnetic field.'],
    probe: ['Galileo descubrió su campo magnético en 1996. JUICE (ESA) llega a Júpiter en 2031 y en 2034 será la primera nave en orbitar una luna que no es la nuestra: Ganímedes.', 'Galileo discovered its magnetic field in 1996. JUICE (ESA) reaches Jupiter in 2031 and in 2034 will become the first spacecraft to orbit a moon other than ours: Ganymede.'],
    log: ['Heliópolis da una vuelta cada 3 min 10 s y ese giro es nuestro peso: 0,64 g en la avenida. En el loop no hay arriba ni abajo; solo la pista.', 'Heliopolis turns once every 3 min 10 s and that spin is our weight: 0.64 g on the avenue. In the loop there is no up or down, only the track.'] },
  miranda: { b: 'miranda',
    star: ['Verona Rupes, de unos 20 km, es el acantilado más alto conocido. Una caída desde arriba duraría unos 12 minutos.', 'Verona Rupes, about 20 km high, is the tallest cliff known. A fall from the top would last about 12 minutes.'],
    probe: ['Voyager 2 la fotografió en 1986 y sigue siendo la única nave que la ha visitado.', 'Voyager 2 photographed it in 1986 and is still the only craft to visit.'],
    log: ['Miranda parece hecha de piezas que no encajan, como si se hubiera roto y vuelto a juntar. El puente cruza justo por encima de una de esas costuras.', 'Miranda looks made of pieces that don’t fit, as if it broke and came back together. The bridge crosses right above one of those seams.'] },
  caloris: { b: 'mercury',
    star: ['La cuenca Caloris mide unos 1.550 km. En Mercurio se pasa de −180 °C de noche a unos 430 °C de día.', 'The Caloris basin is about 1,550 km wide. Mercury swings from −180 °C at night to about 430 °C by day.'],
    probe: ['MESSENGER (2011–2015) cartografió Mercurio entero; BepiColombo (ESA–JAXA) es la misión que le sigue.', 'MESSENGER (2011–2015) mapped all of Mercury; BepiColombo (ESA–JAXA) is the mission that follows.'],
    log: ['Aquí un día dura dos años de Mercurio. Corremos en la franja entre la noche y el día, donde las naves aguantan.', 'One day here lasts two Mercury years. We race in the strip between night and day, where ships can survive.'] },
  triton: { b: 'triton',
    star: ['Tritón gira alrededor de Neptuno en sentido contrario: probablemente fue un objeto lejano capturado por el planeta.', 'Triton orbits Neptune backwards: it was probably a distant object captured by the planet.'],
    probe: ['Voyager 2 (1989) vio en Tritón géiseres de nitrógeno de hasta 8 km de altura.', 'Voyager 2 (1989) saw nitrogen geysers on Triton up to 8 km tall.'],
    log: ['Uno de los lugares más fríos que conocemos. El metal se vuelve frágil: no rozar los muros es cuestión de supervivencia.', 'One of the coldest places we know. Metal turns brittle: staying off the walls is a matter of survival.'] },
  pluto: { b: 'pluto',
    star: ['La luz del Sol tarda unas 5 h 28 min en llegar a Plutón. Su gran «corazón» claro es una llanura de hielo de nitrógeno.', 'Sunlight takes about 5 h 28 min to reach Pluto. Its big bright “heart” is a plain of nitrogen ice.'],
    probe: ['New Horizons pasó junto a Plutón el 14 de julio de 2015, tras nueve años de viaje.', 'New Horizons flew past Pluto on 14 July 2015, after nine years of travel.'],
    log: ['Fin de la ruta. Desde aquí el Sol es solo la estrella más brillante del cielo.', 'End of the route. From here the Sun is just the brightest star in the sky.'] },
};

const nm = (b) => (EN ? b.en : b.es);
const num = (x, d = 0) => x.toLocaleString(EN ? 'en-GB' : 'es-ES', { maximumFractionDigits: d, minimumFractionDigits: d });
const lightTime = (mkm) => { const s = mkm * 1e6 / C_KMS; const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`; };
const dayFmt = (h) => (h < 48 ? `${num(h, 1)} h` : `${num(h / 24, h / 24 < 10 ? 1 : 0)} ${tr('días', 'days')}`);
const E = B.earth;

// filas de la ficha: [etiqueta, valor, comparación con la Tierra]
function facts(b) {
  if (b.d == null) return [];
  const gx = b.g / E.g;
  return [
    [tr('Distancia al Sol', 'Distance to Sun'), `${num(b.d, 1)} M km · ${num(b.d / E.d, 2)} UA`, `${tr('luz del Sol', 'sunlight')}: ${lightTime(b.d)}`],
    [tr('Diámetro', 'Diameter'), `${num(b.D)} km`, b === E ? tr('la regla del atlas', 'the atlas yardstick') : b.D > E.D ? `${num(b.D / E.D, 1)} × ${tr('la Tierra', 'Earth')}` : `${num(100 * b.D / E.D, b.D / E.D < 0.01 ? 2 : 0)} % ${tr('de la Tierra', "of Earth's")}`],
    [tr('Gravedad', 'Gravity'), `${num(gx, gx < 0.01 ? 4 : 2)} g`, gx < 0.98 ? `${tr('saltarías', 'you would jump')} ${num(1 / gx, 1 / gx < 10 ? 1 : 0)} × ${tr('más alto', 'higher')}` : gx > 1.02 ? tr('pesarías más', 'you would weigh more') : tr('como en casa', 'just like home')],
    [tr('Día solar', 'Solar day'), dayFmt(b.day), b === E ? '24 h' : `${num(b.day / 24, b.day / 24 < 10 ? 1 : 0)} × ${tr('un día terrestre', 'an Earth day')}`],
    [tr('Temperatura media', 'Mean temperature'), `${num(b.T)} °C`, `${b.T >= E.T ? '+' : '−'}${num(Math.abs(b.T - E.T))} °C ${tr('frente a la Tierra', 'vs Earth')}`],
  ];
}

// línea de la intro: «Plutón · luz del Sol 5 h 28 min · 0,06 g»
export function atlasLine(id) {
  const a = ATLAS[id]; if (!a) return null;
  const b = B[a.b];
  if (b.d == null) return [nm(b), tr('A 1,3 segundos luz de la Tierra', '1.3 light-seconds from Earth')];
  return [nm(b), `${tr('Luz del Sol', 'Sunlight')} ${lightTime(b.d)} · ${num(b.g / E.g, b.g / E.g < 0.01 ? 4 : 2)} g · ${num(b.T)} °C`];
}

// ── Progreso ──
const KEY = 'sarus-atlas';
function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* sin almacenamiento */ } }
export function atlasTier(id, done) { const s = load(); return Math.max(s[id] || 0, done?.has?.(id) ? 1 : 0); }
// tras la carrera: devuelve las capas nuevas ganadas (para el aviso «Nuevo en tu Atlas»)
export function atlasEarn(id, pos, out, done) {
  if (!ATLAS[id] || out) return [];
  const before = atlasTier(id, null) || 0, t = pos === 1 ? 3 : pos <= 3 ? 2 : 1;
  if (t <= before) return [];
  const s = load(); s[id] = t; save(s);
  const names = [null, tr('Ficha del astro', 'Body card'), tr('Sonda', 'Probe'), tr('Bitácora', 'Logbook')];
  const out2 = []; for (let k = before + 1; k <= t; k++) out2.push(names[k]); return out2;
}
export function atlasReset() { try { localStorage.removeItem(KEY); } catch (e) { /* */ } }

// ── Interfaz ──
const METRICS = [
  ['d', tr('Distancia al Sol', 'Distance to Sun'), (b) => b.d, true, (v) => `${num(v, 0)} M km`],
  ['D', tr('Diámetro', 'Diameter'), (b) => b.D, true, (v) => `${num(v)} km`],
  ['g', tr('Gravedad', 'Gravity'), (b) => b.g / E.g, false, (v) => `${num(v, v < 0.01 ? 4 : 2)} g`],
  ['day', tr('Día solar', 'Solar day'), (b) => b.day, true, (v) => dayFmt(v)],
  ['T', tr('Temperatura', 'Temperature'), (b) => b.T, false, (v) => `${num(v)} °C`],
];

function archHtml(a) {
  const L2 = (v) => (EN ? v[1] : v[0]), e = (x) => String(x).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  return `<div class="at-arch"><span class="label">${tr('Archivo 2266', '2266 archive')} · ${e(L2(a.t))}</span>
    ${a.holo ? `<canvas class="at-holo" data-holo="${a.holo}" aria-label="${tr('Holograma', 'Hologram')}"></canvas>` : ''}
    <p class="at-find">${e(L2(a.f))}</p><p>${e(L2(a.x))}</p></div>`;
}

// epílogo: la última carrera del campeonato, vista en Jaque (Belial, 2356)
const JKEY = 'sarus-jaque';
export function jaqueSave(o) { try { localStorage.setItem(JKEY, JSON.stringify(o)); } catch (e) { /* */ } }
function jaqueLoad() { try { return JSON.parse(localStorage.getItem(JKEY) || 'null'); } catch (e) { return null; } }

export function openAtlas(root, { circuits, done, onClose, beep, fleet = [] }) {
  const tiers = Object.fromEntries(circuits.map((c) => [c.id, atlasTier(c.id, done)]));
  const open = circuits.filter((c) => tiers[c.id] > 0 && ATLAS[c.id]);
  let sel = open[0]?.id || null, metric = 'd', view = 'cards', unholo = [];
  const hs = hload(); let hsel = fleet.find((f) => hs.has(f.def.node))?.def.node || null;
  const jq = jaqueLoad();
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const chart = () => {
    const M = METRICS.find((m) => m[0] === metric);
    const seen = new Map(); seen.set('earth', E);
    for (const c of open) { const k = ATLAS[c.id].b; if (B[k].d != null) seen.set(k, B[k]); }
    const rows = [...seen.values()].sort((a, b) => M[2](a) - M[2](b));
    const W = 560, rh = 26, H = rows.length * rh + 8, x0 = 116, w = W - x0 - 96;
    const vals = rows.map(M[2]), lo = Math.min(...vals), hi = Math.max(...vals);
    let pos;
    if (M[3]) { const a = Math.log10(lo) - 0.15, b = Math.log10(hi); pos = (v) => (Math.log10(v) - a) / (b - a) * w; }
    else { const a = Math.min(0, lo), b = Math.max(0, hi); pos = (v) => (v - a) / (b - a || 1) * w; }
    const zero = M[3] ? 0 : pos(0);
    let s = `<svg class="at-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(M[1])}">`;
    rows.forEach((b, i) => {
      const y = 4 + i * rh, v = M[2](b), p = pos(v), xa = Math.min(zero, p), xb = Math.max(zero, p), me = b === E;
      s += `<text x="${x0 - 10}" y="${y + 16}" text-anchor="end" class="${me ? 'at-ref' : ''}">${esc(nm(b))}</text>`;
      s += `<rect x="${x0 + xa}" y="${y + 6}" width="${Math.max(2, xb - xa)}" height="12" class="${me ? 'at-bar ref' : 'at-bar'}"/>`;
      s += `<text x="${x0 + Math.max(xb, zero) + 8}" y="${y + 16}" class="at-val">${esc(M[4](v))}</text>`;
    });
    if (!M[3]) s += `<line x1="${x0 + zero}" x2="${x0 + zero}" y1="0" y2="${H}" class="at-zero"/>`;
    s += '</svg>';
    return `<div class="at-metrics diff" role="group">${METRICS.map((m) => `<button class="chip" type="button" data-metric="${m[0]}" aria-pressed="${m[0] === metric}">${esc(m[1])}</button>`).join('')}</div>${s}
      <p class="at-note">${M[3] ? tr('Escala logarítmica: cada marca es diez veces la anterior.', 'Log scale: each step is ten times the last.') : ''} ${tr('La Tierra siempre está, como referencia; cada fase terminada añade su astro.', 'Earth is always there as a reference; every finished phase adds its body.')}</p>`;
  };

  const jaque = () => `<div class="at-head"><span class="label">${tr('Epílogo · Orbital Belial, 2356', 'Epilogue · Belial Orbital, 2356')}</span><h2>Jaque</h2><span class="at-kind">${tr('Simulador holográfico de carreras históricas', 'Holographic simulator of historic races')}</span></div>
      <div class="at-jaque"><span class="label">${tr('Temporada 2266 · última carrera', '2266 season · final race')}</span>
        <p class="num"><b>${esc(jq.house || '')}</b> · ${esc(jq.circuit || '')} · ${esc(jq.pos || '')} · ${esc(jq.time || '')}</p></div>
      <div class="at-star"><p>${tr('Noventa años después, en un orbital escondido entre los anillos de Saturno, alguien pide volver a ver la llegada. En Jaque, los habitantes de Belial reviven y apuestan sobre episodios de la historia; esta vez, la tuya.', 'Ninety years later, in an orbital hidden among Saturn’s rings, someone asks to see the finish again. In Jaque, the people of Belial relive and bet on moments of history; this time, yours.')}</p></div>
      <div class="at-log"><p>${tr('«¿Me pones otra vez la última curva? Mi abuelo decía que ahí se ganó la carrera. Esta vez déjame ver la nave que iba segunda.»', '“Can you play the last corner again? Grandad said that was where the race was won. This time I want to watch the ship in second.”')}</p></div>`;

  const detail = () => {
    if (sel === 'jaque' && jq) return jaque();
    if (!sel) return `<p class="at-empty">${tr('Termina tu primera fase para abrir el atlas.', 'Finish your first phase to open the atlas.')}</p>`;
    const c = circuits.find((x) => x.id === sel), a = ATLAS[sel], b = B[a.b], t = tiers[sel];
    const lock = (n, what) => `<div class="at-lock"><span class="label">${what}</span><p>${n === 2 ? tr('Sube al podio en esta fase para abrirla.', 'Finish on the podium here to unlock it.') : tr('Gana esta fase para abrirla.', 'Win this phase to unlock it.')}</p></div>`;
    return `<div class="at-head"><span class="label">${esc(c.num || '')} · ${esc(c.name)}</span><h2>${esc(nm(b))}</h2><span class="at-kind">${esc(EN ? b.kind[1] : b.kind[0])}</span></div>
      ${EMB[sel] ? `<figure class="at-emb"><canvas data-emb="${sel}" role="img" aria-label="${tr('Holograma animado', 'Animated hologram')}: ${esc(EN ? EMB[sel][0][1] : EMB[sel][0][0])}"></canvas>
        <figcaption><span class="label">${tr('Holograma', 'Hologram')} · ${esc(EN ? EMB[sel][0][1] : EMB[sel][0][0])}</span><p>${esc(EN ? EMB[sel][1][1] : EMB[sel][1][0])}</p></figcaption></figure>` : ''}
      ${facts(b).length ? `<dl class="at-facts">${facts(b).map(([k, v, cmp]) => `<dt>${esc(k)}</dt><dd><b class="num">${esc(v)}</b><small>${esc(cmp)}</small></dd>`).join('')}</dl>` : ''}
      <div class="at-star"><span class="label">${tr('Dato estrella', 'Key fact')}</span><p>${esc(EN ? a.star[1] : a.star[0])}</p></div>
      ${t >= 2 ? `<div class="at-probe"><span class="label">${tr('Sonda', 'Probe')}</span><p>${esc(EN ? a.probe[1] : a.probe[0])}</p></div>` : lock(2, tr('Sonda', 'Probe'))}
      ${t >= 2 && ARCH[sel] ? archHtml(ARCH[sel]) : ARCH[sel] ? lock(2, tr('Archivo 2266', '2266 archive')) : ''}
      ${(() => { const hh = fleet.filter((f) => hs.has(f.def.node) && HOUSES[f.def.node]?.at === sel); return hh.length ? `<div class="at-find-h"><span class="label">${tr('En el hangar', 'In the hangar')}</span><div class="diff">${hh.map((f) => `<button class="chip" type="button" data-house="${f.def.node}" data-view="hangar">${esc(f.def.name)} · ${esc(EN ? HOUSES[f.def.node].t[1] : HOUSES[f.def.node].t[0])}</button>`).join('')}</div></div>` : ''; })()}
      ${t >= 3 ? `<div class="at-log"><span class="label">${tr('Bitácora de la piloto', "Pilot's logbook")}</span><p>${esc(EN ? a.log[1] : a.log[0])}</p></div>` : lock(3, tr('Bitácora de la piloto', "Pilot's logbook"))}`;
  };

  const logoKey = (d) => (d.logo || d.node.split('_')[0]);
  const hangarDetail = () => {
    if (!hsel) return `<p class="at-empty">${tr('Termina una carrera con una escudería para abrir su cajón.', 'Finish a race with a house to open its drawer.')}</p>`;
    const f = fleet.find((x) => x.def.node === hsel), d = f.def, lo = SHIP_LORE[hsel] || {}, h = HOUSES[hsel], c = circuits.find((x) => x.id === h.at), here = tiers[h.at] > 0;
    return `<div class="at-head"><span class="label">${esc(d.num)} · ${esc(lo.model || d.name)}</span><h2>${esc(lo.house || d.name)}</h2><span class="at-kind">${esc(lo.cls || '')}</span></div>
      <canvas class="at-holo at-ship" data-ship="${hsel}" aria-label="${tr('Holograma de la nave', 'Ship hologram')}"></canvas>
      <div class="at-hgrid"><figure class="at-plate"><img src="pilots/${hsel.toLowerCase()}-s.webp" alt="${tr('Lámina del piloto', 'Pilot plate')}" loading="lazy"><figcaption>${esc(lo.dock || '')}</figcaption></figure>
        <div class="at-arch"><span class="label">${tr('Objeto de colección · 2266', 'Collection piece · 2266')}</span><p><b>${esc(EN ? h.t[1] : h.t[0])}</b></p><p>${esc(EN ? h.x[1] : h.x[0])}</p>
          ${c ? (here ? `<button class="chip" type="button" data-id="${h.at}">${tr('Se guarda en', 'Kept at')} · ${esc(c.name)}</button>` : `<p class="at-find">${tr('Se guarda en una fase que aún no has descubierto.', 'Kept at a phase you have not discovered yet.')}</p>`) : ''}</div></div>
      ${lo.doctrine ? `<div class="at-log"><span class="label">${tr('Doctrina', 'Doctrine')}</span><p>${esc(lo.doctrine)}</p></div>` : ''}`;
  };
  const hangarGrid = () => `<ol class="at-grid at-hgrid24">${fleet.map((f) => { const d = f.def, on = hs.has(d.node), lo = SHIP_LORE[d.node] || {};
    return `<li><button type="button" class="at-tile${on ? '' : ' locked'}${d.node === hsel ? ' on' : ''}" data-house="${d.node}" ${on ? '' : 'disabled'}>
      <span class="at-n num">${esc(d.num)}</span><b>${on ? esc(d.name) : '· · ·'}</b><small>${on ? esc((lo.house || '').replace(d.name, '').trim() || lo.model || '') : tr('Cajón cerrado', 'Drawer locked')}</small></button></li>`; }).join('')}</ol>`;

  const render = () => {
    unholo.forEach((f) => f()); unholo = [];
    const nOpen = open.length, nAll = circuits.filter((c) => ATLAS[c.id]).length;
    root.innerHTML = `<div class="at-wrap">
      <div class="at-top"><button class="btn" type="button" data-at="close">${tr('Menú', 'Menu')}</button>
        <div><span class="label">${tr('SARUS · Atlas del piloto', "SARUS · Pilot's atlas")}</span><p class="map-sub">${nOpen} / ${nAll} ${tr('lugares anotados', 'places logged')}</p></div>
        <div class="diff"><button class="chip" type="button" data-view="cards" aria-pressed="${view === 'cards'}">${tr('Fichas', 'Cards')}</button><button class="chip" type="button" data-view="chart" aria-pressed="${view === 'chart'}">${tr('Comparar', 'Compare')}</button><button class="chip" type="button" data-view="hangar" aria-pressed="${view === 'hangar'}">${tr('Hangar', 'Hangar')} <small class="num">${hs.size}/${fleet.length}</small></button></div></div>
      <div class="at-body">
        <div class="at-left">${view === 'hangar' ? hangarGrid() : `<ol class="at-grid">${circuits.filter((c) => ATLAS[c.id]).map((c) => { const t = tiers[c.id], b = B[ATLAS[c.id].b];
          return `<li><button type="button" class="at-tile${t ? '' : ' locked'}${c.id === sel ? ' on' : ''}" data-id="${c.id}" ${t ? '' : 'disabled'}>
            <span class="at-n num">${esc(c.num || '')}</span><b>${t ? esc(nm(b)) : '· · ·'}</b><small>${t ? esc(c.name) : tr('Por descubrir', 'Undiscovered')}</small>
            <i class="at-pips">${[1, 2, 3].map((k) => `<em class="${t >= k ? 'on' : ''}"></em>`).join('')}</i></button></li>`; }).join('')}</ol>`}
        ${jq && view !== 'hangar' ? `<button type="button" class="at-tile at-epi${sel === 'jaque' ? ' on' : ''}" data-id="jaque"><span class="at-n num">2356</span><b>Jaque</b><small>${tr('Epílogo · Belial', 'Epilogue · Belial')}</small></button>` : ''}
        </div>
        <section class="at-detail">${view === 'chart' ? chart() : view === 'hangar' ? hangarDetail() : detail()}</section>
      </div></div>`;
    root.querySelectorAll('canvas[data-ship]').forEach((c) => { const f = fleet.find((x) => x.def.node === c.dataset.ship); if (f) unholo.push(mountShipHolo(c, f.node, { color: f.def.flame, logo: LOGOS[logoKey(f.def)] || null })); });
    root.querySelectorAll('canvas[data-emb]').forEach((c) => unholo.push(mountEmblem(c, c.dataset.emb)));
    root.querySelectorAll('canvas[data-holo]').forEach((c) => unholo.push(mountHolo(c, c.dataset.holo)));
  };
  root.onclick = (e) => {
    const q = e.target.closest('[data-at],[data-id],[data-view],[data-metric],[data-house]'); if (!q) return;
    beep?.();
    if (q.dataset.at === 'close') { unholo.forEach((f) => f()); unholo = []; root.hidden = true; root.innerHTML = ''; onClose?.(); return; }
    if (q.dataset.id) { sel = q.dataset.id; view = 'cards'; }
    if (q.dataset.house) hsel = q.dataset.house;
    if (q.dataset.view) view = q.dataset.view;
    if (q.dataset.metric) metric = q.dataset.metric;
    render();
  };
  render(); root.hidden = false;
}

// ── Archivo 2266 (propuesta de Dear, 7 dic 2026): un hallazgo real y una pieza de la temporada por fase.
// Coherencia con *Crónicas de las Guerras de Marte y Nueva Itaka* y *Cortesía del tiempo*. Se abre con el podio (capa 2).
export const ARCH = {
  saturn: { t: ['El mapa que necesita luz', 'The map that needs light'],
    f: ['Cerca del polo sur hay fondos de cráter en sombra permanente: la altura del borde y el ángulo rasante del Sol importan tanto como la latitud.', 'Near the south pole some crater floors lie in permanent shadow: rim height and the grazing Sun matter as much as latitude.'],
    x: ['CALIBUR entrega dos relieves idénticos iluminados en dos momentos distintos. El fondo que sigue oscuro en ambos es el que nunca ve el Sol.', 'CALIBUR hands over two identical reliefs lit at two different moments. The floor that stays dark in both is the one that never sees the Sun.'] },
  arcadia: { t: ['La grada bajo la sombra', 'The stand under the shadow'],
    f: ['Un eclipse deja dos mapas distintos de una misma sombra: el de la umbra y el de la penumbra.', 'An eclipse leaves two different maps of one shadow: the umbra and the penumbra.'],
    x: ['Un archivo de observación pasa del disco solar cubierto que ve una espectadora en la grada a la pequeña sombra que cruza la Tierra vista desde la Luna.', 'An observation file moves from the covered solar disc a spectator sees from the stand to the small shadow crossing Earth seen from the Moon.'] },
  olympus: { t: ['La última fila del Olimpo · «Por Marte»', 'The last row of Olympus · “For Mars”'],
    f: ['Desde cerca, el borde del Olimpo muestra escarpes, desprendimientos y coladas superpuestas: un perfil explica la montaña mejor que una vista entera.', 'Up close, the rim of Olympus shows scarps, landslides and stacked lava flows: a profile explains the mountain better than a full view.'],
    x: ['ILION marca sobre un corte del volcán dónde se levantó una grada; al alejarse, grada y circuito caben en un tramo minúsculo de la ladera. En el archivo del podio de 2200, Noor, con dieciséis años, corrige al locutor que la presenta por su casa de origen: «Por Marte».', 'On a cross-section of the volcano, ILION marks where a stand once rose; pull back and stand and circuit fit in a tiny stretch of slope. In the archive of the 2200 podium, sixteen-year-old Noor corrects the announcer who introduces her by her home house: “For Mars”.'] },
  itaka: { t: ['El turno de guardia', 'The watch shift'],
    f: ['Los puntos de Lagrange no son igual de estables: en el sistema Tierra–Luna, una órbita cerca de L1 exige correcciones periódicas.', 'Lagrange points are not equally stable: in the Earth–Moon system, an orbit near L1 needs regular corrections.'],
    x: ['El parte del muelle muestra, a tiempo acelerado, cómo se apartarían la estación y su corredor de llegada si se omitiera una sola corrección. En la primera hoja de homologación, junto a «altitud sobre el mar», alguien dibujó la Tierra y la Luna.', 'The dock log shows, sped up, how the station and its approach corridor would drift if a single correction were skipped. On the first certification sheet, next to “altitude above sea level”, someone drew Earth and the Moon.'] },
  tharsis: { t: ['La baliza de Raya', "Raya's beacon"],
    f: ['Noctis Labyrinthus, entre Tharsis y Valles Marineris, es una red de valles que se cruzan: en las imágenes de Mars Express cuesta seguir una sola fractura.', 'Noctis Labyrinthus, between Tharsis and Valles Marineris, is a web of crossing valleys: in Mars Express images it is hard to follow a single fracture.'],
    x: ['En 2185, en la sexta noche, Raya volvió sobre sus pasos para socorrer a Irun en el cañón de Ares. El cronómetro siguió corriendo; su baliza acabó la noche en manos de Irun. De aquella carrera nació el estatuto de los correos de NEXUS-82.', 'In 2185, on the sixth night, Raya turned back to help Irun in the Ares canyon. The clock kept running; by the end of the night Irun was holding her beacon. The NEXUS-82 couriers’ charter was born from that race.'] },
  phobos: { t: ['Memorial Stickney', 'Stickney Memorial'],
    f: ['Stickney es un cráter real de unos 9 km, comparable en extensión a un circuito entero de SARUS.', 'Stickney is a real crater about 9 km wide, comparable in size to a whole SARUS circuit.'],
    x: ['El 12 de octubre de 2182 Fobos y Deimos se pierden y Puerto Stickney deja de emitir. El circuito de 2266 es un recinto en órbita marciana levantado según el plano del puerto; una línea en el suelo marca el antiguo borde del cráter.', 'On 12 October 2182 Phobos and Deimos are lost and Port Stickney falls silent. The 2266 circuit is a venue in Mars orbit built from the port’s survey; a line on the floor marks the old crater rim.'] },
  ceres: { t: ['La carga de la Gaviota', 'The Gaviota’s cargo'],
    f: ['Las manchas claras de Occator son depósitos de sales; Dawn distinguió el material brillante del terreno oscuro que lo rodea.', 'Occator’s bright spots are salt deposits; Dawn told the bright material apart from the dark ground around it.'],
    x: ['El manifiesto del carguero que salió de Ceres y llegó a Tharsis: 800 kg de semillas, tres toneladas de medicina y catorce pasajeros. La ruta sirvió para vivir antes de servir para ganar trofeos.', 'The manifest of the freighter that left Ceres for Tharsis: 800 kg of seeds, three tonnes of medicine and fourteen passengers. The route kept people alive before it ever won trophies.'] },
  cassini: { t: ['La sombra tiene altura', 'The shadow has height'],
    f: ['Dafnis levanta ondas en los bordes de la división de Keeler, en el anillo A. Cerca del equinoccio de 2009, Cassini fotografió sus sombras.', 'Daphnis raises waves on the edges of the Keeler gap in the A ring. Near the 2009 equinox, Cassini photographed their shadows.'],
    x: ['El archivo de la Unión conserva la silueta de 2009 en un calco negro: el relieve de las ondas solo aparece al mirar la pieza de canto, como en la fotografía del equinoccio.', 'The Union archive keeps the 2009 silhouette as a black tracing: the waves’ relief only shows when you look at it edge-on, as in the equinox photograph.'] },
  enceladus: { t: ['Un grano, dos destinos', 'One grain, two fates'], holo: 'antares',
    f: ['Parte del hielo expulsado por las fracturas del polo sur alimenta el tenue anillo E de Saturno: la luna y el anillo comparten materia.', 'Some of the ice blown out of the south-pole fractures feeds Saturn’s faint E ring: moon and ring share material.'],
    x: ['ANTARES guarda el filtro de muestreo de un transporte polar, con la escarcha aún en el borde. El trazo sigue un grano expulsado al espacio hasta el anillo E, por fuera de los anillos principales que se ven en CASSINI.', 'ANTARES keeps the sampling filter of a polar transport, frost still on its rim. The trace follows one ejected grain out to the E ring, beyond the main rings seen at CASSINI.'] },
  tiphares: { t: ['La primera tribuna · Entrada de obra, 2266', 'The first stand · Site pass, 2266'], holo: 'tiphares',
    f: ['A unos 50 km de altitud, la presión de Venus se parece a la terrestre al nivel del mar y las temperaturas rondan los 30–70 °C, bajo nubes de ácido sulfúrico.', 'About 50 km up, Venus’s pressure is close to Earth’s at sea level and temperatures sit around 30–70 °C, under sulphuric acid clouds.'],
    x: ['En 2266 la plataforma de adaptación vive su montaje final: empezará a transmitir a la Tierra y a la base del cráter Platón en 2267. Los pétalos de la ciudad aún son plano. «Mi madre pidió un piso cuando Típhares aún cabía en un plano de papel. Hoy, desde la recta de meta, le he enseñado dónde irá su ventana.»', 'In 2266 the adaptation platform is in its final assembly: it will start transmitting to Earth and to the Plato crater base in 2267. The city’s petals are still a plan. “My mother put her name down for a flat when Típhares still fitted on a sheet of paper. Today I stood on the home straight and showed her where her window would go.”'] },
  europa: { t: ['La firma de Hellas', 'The Hellas signature'],
    f: ['En Conamara Chaos, Galileo vio bloques de hielo fracturados, desplazados y girados: aún se reconoce qué bordes encajaron.', 'In Conamara Chaos, Galileo saw ice blocks broken, shifted and turned: you can still tell which edges once fitted.'],
    x: ['La piloto de SCUBA recompone dos fragmentos; al dorso, el calco de la firma curva de una instaladora formada en Hellas. Hacia 2252, los luminarios de Hellas ya habían llevado su oficio a Europa y Calisto.', 'The SCUBA pilot fits two fragments back together; on the back, a tracing of the curved signature of an installer trained in Hellas. By 2252 the Hellas luminaries had taken their craft to Europa and Callisto.'] },
  io: { t: ['El reloj de Ío', 'The clock of Io'],
    f: ['Juno registró un reflejo especular en Loki Patera, señal de superficies muy lisas. En 1676 los eclipses de Ío permitieron a Ole Rømer deducir que la luz tarda en viajar.', 'Juno caught a specular glint on Loki Patera, a sign of very smooth surfaces. In 1676 Io’s eclipses let Ole Rømer work out that light takes time to travel.'],
    x: ['HUE-MING guarda una esfera con dos agujas: una marca la predicción del eclipse de Ío, la otra la hora observada desde la Tierra. Al mover la Tierra en su órbita, el eclipse parece adelantarse o retrasarse.', 'HUE-MING keeps a dial with two hands: one shows the predicted eclipse of Io, the other the time seen from Earth. Move Earth along its orbit and the eclipse seems to come early or late.'] },
  miranda: { t: ['El puente visto desde abajo', 'The bridge seen from below'],
    f: ['Voyager 2 registró grandes surcos en forma de V. La altura de Verona Rupes es una estimación a partir de las imágenes.', 'Voyager 2 recorded huge V-shaped grooves. The height of Verona Rupes is an estimate from the images.'],
    x: ['THULE deja en el hangar la sección de Verona con la marca del puente: lo que se cruzó en segundos recupera su escala. Es la misma sombra en la que, mucho después, se internará la Suspiro Estelar.', 'THULE leaves the Verona cross-section in the hangar with the bridge marked: what you crossed in seconds gets its scale back. It is the same shadow the Suspiro Estelar will enter, long afterwards.'] },
  caloris: { t: ['El segundo amanecer', 'The second sunrise'],
    f: ['Desde ciertas longitudes, cerca del perihelio, el Sol asoma, retrocede bajo el horizonte y vuelve a salir: la rotación lenta compite con la velocidad orbital.', 'From certain longitudes, near perihelion, the Sun rises, slips back below the horizon and rises again: slow rotation competes with orbital speed.'],
    x: ['Una estación de observación en la longitud justa deja una tira de tres exposiciones del mismo amanecer, con una escala del tiempo real transcurrido.', 'An observation post at the right longitude leaves a strip of three exposures of the same sunrise, with a scale of the real time elapsed.'] },
  triton: { t: ['La manga de viento más larga', 'The longest windsock'],
    f: ['Voyager 2 fotografió trazas oscuras sobre el casquete austral; su orientación conserva el viento que arrastró el material.', 'Voyager 2 photographed dark streaks on the southern cap; their direction preserves the wind that carried the material.'],
    x: ['AKO RESEARCH emite partes de visibilidad desde su base Loki, un topónimo local de SARUS, distinto de la Loki Patera de Ío. Sobre el mapa polar, las direcciones de las manchas se leen como un registro meteorológico.', 'AKO RESEARCH issues visibility reports from its Loki base, a local SARUS place name, not Io’s Loki Patera. On the polar map, the streak directions read like a weather log.'] },
  pluto: { t: ['¿Dónde está Caronte?', 'Where is Charon?'],
    f: ['Plutón y Caronte se muestran siempre la misma cara. Desde Virgil Fossae (unos 108°–136° E), Caronte queda bajo el horizonte; el nombre recuerda al Virgilio que guía a Dante.', 'Pluto and Charon always show each other the same face. From Virgil Fossae (about 108°–136° E), Charon stays below the horizon; the name recalls Virgil, Dante’s guide.'],
    x: ['En el mirador de SAILETOR solo hay una flecha grabada que apunta bajo los pies: para ver la luna hay que ir al otro hemisferio.', 'The SAILETOR lookout has a single engraved arrow pointing beneath your feet: to see the moon you must go to the other hemisphere.'] },
};

// ── Cajones de las escuderías (propuesta de Dear, 7 dic 2026): un objeto de colección por casa.
// Se abre al terminar por primera vez una carrera con esa escudería (localStorage 'sarus-houses'). at: fase donde se guarda la pieza.
export const HOUSES = {
  KIBEROS_17: { at: 'phobos', t: ['Placa del último recorrido de evacuación de una tribuna de Stickney', 'Plate of the last evacuation route from a Stickney stand'],
    x: ['La misma persona que revisa el blindaje tiene que responder por quienes están sentados detrás.', 'The same person who checks the armour has to answer for the people seated behind it.'] },
  ANTARES_20: { at: 'enceladus', t: ['Filtro de muestreo de un transporte polar de Encélado', 'Sampling filter from an Enceladus polar transport'],
    x: ['La escarcha en el borde conserva una historia de logística y hielo.', 'The frost on its rim keeps a story of logistics and ice.'] },
  THULE_3: { at: 'miranda', t: ['Croquis de regreso a casa desde Verona Rupes', 'Sketch of the way home from Verona Rupes'],
    x: ['La reserva de autonomía está anotada a lápiz en cada desvío del recorrido.', 'The range reserve is pencilled in at every turn-off along the route.'] },
  ADAX_7: { at: 'tiphares', t: ['Muestra de revestimiento del primer balcón de Típhares', 'Cladding sample from the first balcony of Típhares'],
    x: ['Una mitad estuvo al abrigo y la otra se expuso a las nubes. La diferencia se aprecia al girarla.', 'One half was sheltered and the other exposed to the clouds. Turn it and you see the difference.'] },
  X3LEE_11: { at: 'tiphares', t: ['Perfil de una aproximación entre nubes, firmado por dos generaciones de pilotos de pruebas', 'Profile of an approach through clouds, signed by two generations of test pilots'],
    x: ['Las dos trazadas responden de manera distinta al mismo viento lateral.', 'The two lines answer the same crosswind in different ways.'] },
  RAMA_14: { at: 'arcadia', t: ['Maqueta de un trofeo encargado a un taller de Ciudad Caronte', 'Model of a trophy commissioned from a Charon City workshop'],
    x: ['Una pequeña marca de soldadura delata que la pieza fue una cabina de carguero. El encargo es un homenaje nuevo a los anacronópteros.', 'A small weld mark gives away that the piece was once a freighter cockpit. The commission is a new homage to the anachronopters.'] },
  ORION_18: { at: 'ceres', t: ['Carta plegada de la ruta Ceres–Tharsis de la Gaviota', 'Folded chart of the Gaviota’s Ceres–Tharsis route'],
    x: ['Una marca de atraque abre el testimonio de la mujer que recibió a la piloto con una taza.', 'A docking mark opens the account of the woman who welcomed the pilot with a cup.'] },
  ILION_1: { at: 'olympus', t: ['Sección de la cercha de una grada del Olimpo', 'Section of a truss from an Olympus grandstand'],
    x: ['Los nombres punzonados en el metal son los de quienes montaron la estructura.', 'The names punched into the metal belong to the people who built it.'] },
  LUDOX_4: { at: 'saturn', t: ['Dos placas de calibración tomadas al borde de la sombra lunar', 'Two calibration plates taken at the edge of the lunar shadow'],
    x: ['Una hendidura casi invisible en la primera se vuelve inequívoca en la segunda.', 'A nearly invisible notch on the first becomes unmistakable on the second.'] },
  NEXUS_8: { at: 'tharsis', t: ['Copia prestada de una baliza blanca y carmesí de NEXUS-82', 'Borrowed copy of a white-and-crimson NEXUS-82 beacon'],
    x: ['La escudería orbital rinde homenaje a los correos de Raya. Es un préstamo de archivo: los une el recuerdo, no una genealogía de empresa.', 'The orbital house honours Raya’s couriers. It is an archive loan: memory links them, not a corporate lineage.'] },
  HUEMING_12: { at: 'io', t: ['Esfera del reloj de Rømer con sus dos agujas', 'Rømer’s clock face with its two hands'],
    x: ['Una indica la predicción del eclipse de Ío y la otra la hora observada desde la Tierra. La diferencia es el tiempo que tarda la luz.', 'One shows the predicted eclipse of Io and the other the time observed from Earth. The gap is the time light takes to travel.'] },
  PHANTOM_19: { at: 'helix', t: ['Traza enmarcada del magnetómetro de Galileo, 1996', 'Framed trace from Galileo’s magnetometer, 1996'],
    x: ['La línea que delató el campo magnético de Ganímedes. La escudería que se esconde en el ruido de Júpiter la cuelga a la entrada: todo lo oculto acaba dejando una huella.', 'The line that gave away Ganymede’s magnetic field. The house that hides in Jupiter’s noise hangs it at the entrance: everything hidden leaves a trace in the end.'] },
  SCUBA_2: { at: 'europa', t: ['Calco de la firma de una instaladora formada en Hellas', 'Tracing of the signature of an installer trained in Hellas'],
    x: ['La firma curva permite seguir el viaje de un oficio desde Marte hasta el hielo de Europa.', 'The curved signature lets you follow a craft’s journey from Mars to the ice of Europa.'] },
  PRIMEX_5: { at: 'itaka', t: ['Primera hoja de homologación de Nueva Itaka', 'First homologation sheet from Nueva Itaka'],
    x: ['Junto a la casilla impresa «altitud sobre el mar» alguien ha dibujado la Tierra y la Luna.', 'Next to the printed box “altitude above sea level” someone has drawn the Earth and the Moon.'] },
  MANTA_9: { at: 'ceres', t: ['Dos muestras de la misma vista de Occator', 'Two prints of the same view of Occator'],
    x: ['Una es la vista visible y la otra la composición en falso color de Dawn: en la segunda, la sal brilla como otra cosa.', 'One is the visible view and the other Dawn’s false-colour composite: in the second, the salt shines like something else.'] },
  VEGA_13: { at: 'cassini', t: ['Tira de telemetría de dos salidas de curva en Saturno', 'Telemetry strip of two corner exits at Saturn'],
    x: ['Las dos naves alcanzaron la misma velocidad punta. Las marcas del motor muestran cuál empezó a ganar terreno antes.', 'Both ships reached the same top speed. The engine marks show which one started gaining ground first.'] },
  UBIK_15: { at: 'miranda', t: ['Patín de prueba que rozó el pretil del puente de Miranda', 'Test skid that grazed the parapet of the Miranda bridge'],
    x: ['La marca del roce se puede comparar con el punto correspondiente del registro de cabina.', 'The scrape mark can be matched against the same moment in the cockpit log.'] },
  WOLFEN_6: { at: 'phobos', t: ['Tarjeta de cierre de pista en el Memorial Stickney', 'Track-closing card from the Stickney Memorial'],
    x: ['La última firma es de la patrulla que comprobó que todos los vehículos habían vuelto.', 'The last signature belongs to the patrol that checked every vehicle had come back.'] },
  BERLIN_10: { at: 'arcadia', t: ['Lámina de las dos rectas del viejo circuito berlinés', 'Print of the two straights of the old Berlin circuit'],
    x: ['Superpuesta a un ensayo de SARUS, se ve qué reconocería un espectador del antiguo automovilismo.', 'Laid over a SARUS test run, it shows what a spectator of old motor racing would recognise.'] },
  ALTAIR_16: { at: 'olympus', t: ['Resguardo de un resultado enviado de Marte a la Tierra', 'Receipt for a result sent from Mars to Earth'],
    x: ['Dos sellos dan la hora de salida y la de llegada. En la fecha conmemorativa, el 12 de octubre de 2266, los separan unos catorce minutos: lo que tarda la luz.', 'Two stamps give the time sent and the time received. On the memorial date, 12 October 2266, about fourteen minutes separate them: the time light takes.'] },
  EOS_24: { at: 'phobos', t: ['Plano de Stickney que la IA de a bordo proyecta sobre el hangar', 'Map of Stickney that the onboard AI projects over the hangar'],
    x: ['Una sola coordenada recupera la puerta del antiguo puerto y deja ver qué ocupa su lugar en 2266.', 'A single coordinate brings back the gate of the old port and shows what stands in its place in 2266.'] },
  VOSTOK_21: { at: 'triton', t: ['Cuaderno de patrulla orbital de Tritón', 'Triton orbital patrol notebook'],
    x: ['Un esquema visto desde el polo norte de Neptuno muestra a Tritón recorriendo su órbita en sentido contrario al giro del planeta.', 'A sketch seen from Neptune’s north pole shows Triton running its orbit against the planet’s spin.'] },
  AKO_23: { at: 'triton', t: ['Parte de visibilidad de largo alcance emitido desde la base de Tritón', 'Long-range visibility report issued from the Triton base'],
    x: ['Anotadas sobre el mapa polar, las direcciones de las manchas oscuras se leen como un registro del viento.', 'Marked on the polar map, the directions of the dark streaks read like a wind record.'] },
  SAILETOR_22: { at: 'pluto', t: ['Disco de horizonte de Virgil Fossae con la marca de Caronte en el reverso', 'Horizon disc from Virgil Fossae with Charon’s mark on the back'],
    x: ['Para encontrar la luna, la piloto tiene que darle la vuelta al disco.', 'To find the moon, the pilot has to turn the disc over.'] },
};
const HKEY = 'sarus-houses';
const hload = () => { try { return new Set(JSON.parse(localStorage.getItem(HKEY) || '[]')); } catch (e) { return new Set(); } };
// devuelve true si el cajón se abre ahora por primera vez
export function houseEarn(node, out) { if (out || !HOUSES[node]) return false; const s = hload(); if (s.has(node)) return false; s.add(node); try { localStorage.setItem(HKEY, JSON.stringify([...s])); } catch (e) { /* */ } return true; }
export function housesReset() { try { localStorage.removeItem(HKEY); } catch (e) { /* */ } }
