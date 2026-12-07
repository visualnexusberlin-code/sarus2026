// Atlas del piloto: lo que una piloto de SARUS anotaría de cada lugar donde corre. Se abre por capas:
//   1 · terminar la fase (sin ser eliminada): ficha del astro y dato estrella
//   2 · podio (1.º–3.º): la sonda que lo visitó de verdad
//   3 · victoria: la bitácora de la piloto
// Cifras de planetas: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov). Lunas: páginas de NASA Science.
// Progreso solo en este navegador (localStorage 'sarus-atlas'), sin cuentas ni datos personales.
import { L as tr, EN } from './i18n.js';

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
    log: ['Más caliente que Mercurio aunque está el doble de lejos del Sol: sus nubes atrapan el calor. La ciudadela flota por encima, donde se puede vivir.', 'Hotter than Mercury despite being twice as far from the Sun: its clouds trap the heat. The citadel floats above, where life is possible.'] },
  europa: { b: 'europa',
    star: ['Bajo el hielo de Europa hay un océano. Las estimaciones científicas le atribuyen unas dos veces el agua de todos los océanos de la Tierra.', 'Beneath Europa’s ice lies an ocean. Scientific estimates put it at about twice the water of all Earth’s oceans.'],
    probe: ['Galileo (1995–2003) encontró los indicios del océano; Europa Clipper llegará en 2030 para estudiarlo.', 'Galileo (1995–2003) found the first signs of the ocean; Europa Clipper arrives in 2030 to study it.'],
    log: ['El hielo canta bajo la nave. Debajo, a decenas de kilómetros, hay más agua que en casa.', 'The ice sings under the ship. Tens of kilometres below there is more water than at home.'] },
  io: { b: 'io',
    star: ['Ío es el mundo más volcánico conocido. Loki es un lago de lava de unos 200 km de ancho.', 'Io is the most volcanic world known. Loki is a lava lake about 200 km across.'],
    probe: ['Juno pasó a unos 1.500 km de Ío en diciembre de 2023 y en febrero de 2024.', 'Juno flew about 1,500 km above Io in December 2023 and February 2024.'],
    log: ['Júpiter estruja Ío en cada órbita y ese roce lo funde por dentro. El suelo nunca está quieto.', 'Jupiter squeezes Io on every orbit and the friction melts it from inside. The ground is never still.'] },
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

export function openAtlas(root, { circuits, done, onClose, beep }) {
  const tiers = Object.fromEntries(circuits.map((c) => [c.id, atlasTier(c.id, done)]));
  const open = circuits.filter((c) => tiers[c.id] > 0 && ATLAS[c.id]);
  let sel = open[0]?.id || null, metric = 'd', view = 'cards';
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

  const detail = () => {
    if (!sel) return `<p class="at-empty">${tr('Termina tu primera fase para abrir el atlas.', 'Finish your first phase to open the atlas.')}</p>`;
    const c = circuits.find((x) => x.id === sel), a = ATLAS[sel], b = B[a.b], t = tiers[sel];
    const lock = (n, what) => `<div class="at-lock"><span class="label">${what}</span><p>${n === 2 ? tr('Sube al podio en esta fase para abrirla.', 'Finish on the podium here to unlock it.') : tr('Gana esta fase para abrirla.', 'Win this phase to unlock it.')}</p></div>`;
    return `<div class="at-head"><span class="label">${esc(c.num || '')} · ${esc(c.name)}</span><h2>${esc(nm(b))}</h2><span class="at-kind">${esc(EN ? b.kind[1] : b.kind[0])}</span></div>
      ${facts(b).length ? `<dl class="at-facts">${facts(b).map(([k, v, cmp]) => `<dt>${esc(k)}</dt><dd><b class="num">${esc(v)}</b><small>${esc(cmp)}</small></dd>`).join('')}</dl>` : ''}
      <div class="at-star"><span class="label">${tr('Dato estrella', 'Key fact')}</span><p>${esc(EN ? a.star[1] : a.star[0])}</p></div>
      ${t >= 2 ? `<div class="at-probe"><span class="label">${tr('Sonda', 'Probe')}</span><p>${esc(EN ? a.probe[1] : a.probe[0])}</p></div>` : lock(2, tr('Sonda', 'Probe'))}
      ${t >= 3 ? `<div class="at-log"><span class="label">${tr('Bitácora de la piloto', "Pilot's logbook")}</span><p>${esc(EN ? a.log[1] : a.log[0])}</p></div>` : lock(3, tr('Bitácora de la piloto', "Pilot's logbook"))}`;
  };

  const render = () => {
    const nOpen = open.length, nAll = circuits.filter((c) => ATLAS[c.id]).length;
    root.innerHTML = `<div class="at-wrap">
      <div class="at-top"><button class="btn" type="button" data-at="close">${tr('Menú', 'Menu')}</button>
        <div><span class="label">${tr('SARUS · Atlas del piloto', "SARUS · Pilot's atlas")}</span><p class="map-sub">${nOpen} / ${nAll} ${tr('lugares anotados', 'places logged')}</p></div>
        <div class="diff"><button class="chip" type="button" data-view="cards" aria-pressed="${view === 'cards'}">${tr('Fichas', 'Cards')}</button><button class="chip" type="button" data-view="chart" aria-pressed="${view === 'chart'}">${tr('Comparar', 'Compare')}</button></div></div>
      <div class="at-body">
        <ol class="at-grid">${circuits.filter((c) => ATLAS[c.id]).map((c) => { const t = tiers[c.id], b = B[ATLAS[c.id].b];
          return `<li><button type="button" class="at-tile${t ? '' : ' locked'}${c.id === sel ? ' on' : ''}" data-id="${c.id}" ${t ? '' : 'disabled'}>
            <span class="at-n num">${esc(c.num || '')}</span><b>${t ? esc(nm(b)) : '· · ·'}</b><small>${t ? esc(c.name) : tr('Por descubrir', 'Undiscovered')}</small>
            <i class="at-pips">${[1, 2, 3].map((k) => `<em class="${t >= k ? 'on' : ''}"></em>`).join('')}</i></button></li>`; }).join('')}</ol>
        <section class="at-detail">${view === 'chart' ? chart() : detail()}</section>
      </div></div>`;
  };
  root.onclick = (e) => {
    const q = e.target.closest('[data-at],[data-id],[data-view],[data-metric]'); if (!q) return;
    beep?.();
    if (q.dataset.at === 'close') { root.hidden = true; root.innerHTML = ''; onClose?.(); return; }
    if (q.dataset.id) { sel = q.dataset.id; view = 'cards'; }
    if (q.dataset.view) view = q.dataset.view;
    if (q.dataset.metric) metric = q.dataset.metric;
    render();
  };
  render(); root.hidden = false;
}
