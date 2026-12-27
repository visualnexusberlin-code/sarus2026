# Prototipo SATURN-6 — decisiones técnicas y visuales

## Estado (prototipo 10)
Hangar con las 8 naves, dificultad y circuito → intro "vuelo de águila" → parrilla de 8 (jugador 6º) → 3 vueltas con IA → clasificación. Portátil (teclado/mando) y móvil (táctil). Publicado como página única (~5,8 MB, modelos gzip+base64 incrustados; el visor bloquea módulos JS y archivos sueltos).

## Circuito (SATURN-6_v03)
- GLB: 6,39 km, 32 m de ancho, deck 70–240 m, pendiente media 8,6 %, máx. 34 %. Línea central desde `TRACK | continuous 32m racing deck` (516 secciones × 16 vértices).
- **Relieve amplificado en el juego** (config `relief`): perfil ×1,45 + ondulaciones → 20–299 m, pendiente media 15 %, máx. 50 %. `?flat` lo desactiva.
- Sentido de carrera: el de los numerales del suelo. `?reverse` invierte.
- Añadidos procedurales: túnel de 300 m con lucernarios; 3 puentes (viga, arco, doble pasarela).

## Flota v08 (`ships8.glb`) · 12 escuderías
Todas procedurales desde los bocetos (`shipyard/`), salvo PRIME-EX (modelo original). XELTHUS → **THULE**.
| # | Nave | Colores | V/A/M | Blindaje | Tipografía (tratamiento) | Desgaste |
|---|---|---|---|---|---|---|
| 01 | ILION | azul + plata | 5/4/3 | 3 | Audiowide (placa azul noche, cursiva, estela) · logo: cimera troyana | medio |
| 02 | SCUBA | amarillo + petróleo | 3/4/5 | 5 | Bungee Shade · logo: ojo de buey con burbujas | alto |
| 03 | THULE | púrpura + pizarra | 3/5/4 | 4 | Tektur (calada en placa clara) · logo: estrella del norte sobre picos | bajo |
| 04 | LUDOX | petróleo + naranja | 4/3/5 | 5 | Big Shoulders Stencil (relieve) · logo: tuerca hexagonal con galones | alto |
| 05 | PRIME-EX | perla + bermellón | 4/4/4 | 4 | (original) · logo: proa triangular | — |
| 06 | WOLFEN | lima + negro | 5/5/2 | 3 | Knewave (cursiva, contorno) · logo: lobo facetado | medio |
| 07 | ADAX | naranja + negro | 5/3/4 | 4 | Faster One (sombra) · logo: A con faro | medio |
| 08 | NEXUS | marino + cian | 4/5/3 | 4 | Wallpoet · logo: tridente | medio |
| 09 | MANTA | blanco perla + grafito + rosa | 4/4/4 | 4 | Syncopate rosa (sombra) · logo: manta raya | bajo |
| 10 | BERLIN | blanco + naranja + negro (+rojo) | 5/4/3 | 3 | Unbounded (placa roja) · logo: torre con esfera | medio |
| 11 | X3LEE | perla + negro | 4/3/5 | 4 | Major Mono Display · logo: X y tres trazos | mínimo |
| 12 | HUE-MING | gris + pavonado (+naranja) | 3/5/4 | 5 | Russo One (placa pavonada) · logo: rotor de turbina | muy alto |

Acabado común: paneles en relieve, desgaste por máscaras (sustituibles por texturas propias con `setWear`), bandas de ruptura negras/metal oscuro, nombre grande desgastado en el costado, rotulación técnica, piloto con casco de PILOTOS.png tras cabina translúcida, emisores de levitación y filetes con el color de escudería.
Hangar: el logo 3D de cada escudería flota y gira sobre la nave.
Geometría rehecha desde los bocetos en prototipo 08: ILION, MANTA, HUE-MING, LUDOX.
Pendiente: legibilidad del nombre en WOLFEN (se mezcla con su librea) y HUE-MING; BERLIN solo se lee por el costado sin cuchilla; siguiente pasada de geometría para ADAX, SCUBA y WOLFEN si se quiere más fidelidad.

## Juego
- Esferas: verde = boost; roja = cohete (máx. 2). Filas de 3 cada 430 m.
- Cohete teledirigido: impacto = frenazo, trompo, 0,7 s sin control y −1 de blindaje. A cero: explosión, reaparición a los 3 s, 60 m atrás, blindaje lleno, 2,5 s invulnerable.
- Giro brusco (doble toque izquierda/derecha; LB/RB en mando; deslizamiento rápido en móvil): desde el prototipo 10 es una **ráfaga de pilotaje asistido** de 0,5 s. La nave lee la curva y traza sola hacia una línea al 40 % del muro del lado pedido, con más autoridad de giro y agarre ×2,2, y devuelve el control en 0,4 s. Ya no da tirón ni cruza la nave al muro contrario.
- Cámaras: persecución, cercana (tercera persona pegada al casco), lejana, morro.
- **Cercanía de carrera** sin tocar el concepto: rebufo (6–50 m detrás, +6 % punta), errores humanos de la IA, 3 dificultades, acercamiento solo con huecos grandes.
- **Levitación magnética** (prototipo 10): el tablero atrae la nave. En los valles el colchón se comprime (hasta −0,7 m) y en las crestas la nave se separa según v² × curvatura vertical (2 m en SATURN-6, 4,5 m en ARCADIA-2, hasta 6 m en OLYMPUS-3) y vuelve a caer con un muelle más blando arriba. El morro cabecea con la rasante. La pendiente pesa más (0,5 g): se gana en bajada y se paga en subida.
- **Asistencia de dirección** (tecla H) más arcade: +45 % de giro a alta velocidad, lee el 75 % de la curva, se realinea sola, seguro de muro (si en 0,55 s va a tocar el guardarraíl, gira hacia dentro) y los golpes cuestan un 60 % menos.
- **Pista más ancha en las curvas**: +8 % en las curvas medias y cerradas (≈30 % del trazado), sin cambiar el trazado. Muro, bordillos, piezas del tablero y colisiones siguen el ensanche (`track.wAt`).
- **Dificultades** rehechas: la IA tiene un abanico de habilidad más amplio y un ritmo global por dificultad (Fácil 90 %, Normal 94,5 %, Difícil 100 %). En Fácil los rivales esperan si se escapan más de 60 m.

## ARCADIA-2 (segundo circuito, campeonato)
- Mismo GLB en sentido inverso; relieve ×2,25 con holgura mínima de 30 m sobre suelo/edificios: cota −21 a 386 m, pendiente media 21 %, máx. 80 %. En las crestas se despega más (levitación hasta 8 m).
- Costa al sol: cielo azul con nubes, mar turquesa que cubre la cuenca de lava, isla verde con campos de lavanda, girasol y amapola, cipreses, pinos piñoneros y arbustos en flor, ciudad en cal/terracota/ocre/azul/rosa, pilares terracota, costillas turquesa, casetas de colores en el agua.
- Pista: líneas blancas, discontinuas amarillas, chevrons magenta, bordillos amarillo/azul, balizas magenta, guía turquesa. Grading sin monocromo.
- Se desbloquea al terminar SATURN-6; campeonato de 2 carreras, puntos 15-12-10-8-6-5-4-3-2-1. En el visor publicado el desbloqueo no persiste entre visitas: triple toque en el chip bloqueado.

## OLYMPUS-3 (tercera fase, Marte)
- Circuito generado (`js/mars.js`), no sale del GLB: trazado digitalizado de la referencia (silueta tipo Spa), escalado a 8,8 km y suavizado para radios aptos a 600 km/h.
- Sobre el borde de la caldera del Olympus Mons: la recta larga corre por el filo con el abismo (paredes de ~2,5 km con terrazas) a un lado; la segunda mitad baja por la ladera exterior con coladas radiales. Curvatura del planeta en el horizonte.
- Cotas que siguen la montaña (−246 a +88 m): bajada y subida tipo Eau Rouge, cresta en la recta. **Dos saltos** sobre grietas (el tablero se corta; la nave vuela en parábola según su velocidad) y **túnel de ~670 m** dentro de una lengua de lava.
- Atardecer azul marciano (referencia de Dear): sol diminuto casi en el horizonte al final de la recta, halo azul frío, cielo tostado, suelo óxido con campos de rocas oscuras, bruma densa en las capas bajas, velos de polvo arrastrados por el viento y remolinos en la ladera. Grading más monocromo.
- Se desbloquea tras ARCADIA-2; el campeonato pasa a 3 carreras.

## NUEVA-ITAKA (cuarta fase, isla orbital)
- Circuito generado (`js/itaka.js`): trazado digitalizado de la referencia del Nordschleife (103 puntos ajustados a la banda de la imagen), 10,5 km.
- Isla flotante en órbita baja: praderas, parcelas y bosques de pinos; cara inferior de roca que cuelga en el vacío y rocas flotando alrededor. Dos colinas altas (Hohe Acht ≈ 290 m y Wehrseifen ≈ 250 m) con subidas de hasta el 26 %.
- La pista va entera dentro de un **tubo continuo**: cristal liso con cuadernas, cristal con rejilla hexagonal en las subidas y en tramos alternos, y **paneles hexagonales luminosos** en los tramos subterráneos (Flugplatz y Schwalbenschwanz). Las bocas llevan pórtico en arco con aro de luz.
- Cúpula de rejilla hexagonal sobre toda la isla. Fondo: espacio con 9000 estrellas, la **Tierra** (océanos, continentes, nubes, luces nocturnas y atmósfera) y la **Luna**.
- Se desbloquea tras OLYMPUS-3; el campeonato pasa a 4 carreras.
- Música propia: *Velvet Velocity* (`music-velvet-velocity.mp3`, compuesta por Dear con Gemini); antes sonaba *Obsidian Perimeter*, que se repetía en cuatro fases.

## Relieve del tablero (todos los circuitos)
Piezas alzadas reales (`js/deckdetail.js`): costillas transversales en frenadas, bordillos en diente de sierra por el interior de las curvas, carriles en relieve y campos de placas hexagonales en rectas, cajones de parrilla en la salida.

## Dirección visual
Monocromo cálido (saturación 0,3) con colores intensos conservados. Brillo frontal del sol y de las toberas rebajado para que las naves se lean. Estela de propulsión continua y translúcida en el color de cada escudería.

## Siguiente
Ajuste fino jugando (dificultad Normal como referencia), sonido por nave, escudos/más armas, tercer circuito (añadir entrada en `js/circuits.js`), música/ambiente por circuito.

## CERES TRANSIT (nodo 07, cinturón principal)
- Circuito generado (`js/ceres.js`), trazado propio sin origen en ningún circuito real: planta en «8» cerrada numéricamente, 8,28 km, cotas −257 a +125 m. Entre PHOBOS y EUROPA.
- **Tramos:** parrilla en una plataforma minera frente al asteroide Alfa · **TRIPLE BORE**, túnel perforado de 1,2 km con tres carriles (izquierdo de impulso, centro neutro, derecho de gases que recargan el boost y frenan) · paso por dentro de Gamma (el nudo del 8) · **THE DROP**, el tablero se corta y se cae 50 m · **THE GEODE**, asteroide hueco Beta con hélice libre alrededor de un núcleo de cristal que gira · **THE WALL**, pared a 55° que sube 268 m por la cara de Gamma y termina en un despegue balístico de ~90 m sobre la cumbre · **SHADOW STRAIGHT**, recta entre campos de fuerza con impactos anunciados.
- **Elemento nuevo, la pared:** `wallGrip` en `circuits.js` (pendiente > 0,62, 380 km/h). Por debajo, la nave se despega, pierde empuje y la pendiente pesa el doble (`ship.js`); nunca se queda clavada. Aviso MAG GRIP en el HUD.
- **Recta:** impactos cada 2–4 s delante de alguna nave (aro de aviso 1,6 s, roca, destello; frenazo y trompo). Rebufo de iones: 2,2 s pegado a otra nave repara +1 de blindaje.
- **Estética:** contraluz con el sol bajo de frente en la salida, polvo dorado y rayos de luz, roca parda con motas de sal, acentos blanco sal y ámbar sodio. Ceres gibosa al fondo, banda del cinturón en el cielo. Túnel redondo de broca (frente al octógono de PHOBOS) y tubo de celosía abierto (frente al cristal de NUEVA ITAKA).
- **Rendimiento:** ~2.000 rocas instanciadas en 5 formas que giran en el shader, pasillo libre de 60 m alrededor de la pista. Versión ligera: unas 620 rocas de baja resolución.
- **Intro propia (24,5 s):** teleobjetivo desde el fondo del enjambre con Gamma recortada contra el sol, paso entre rocas, la pared de perfil, despegue sobre el vacío y bajada a SHADOW STRAIGHT hasta la parrilla. `EagleFlight` desplaza la llegada común cuando una intro propia dura más.

## ENCELADUS (nodo 09·B, sistema de Saturno)
- `js/enceladus.js`. Trazado con la silueta de Japón (44 puntos de control, ~9 km), salida en la recta de la costa oeste.
- Superficie (0–0,32 y 0,855–1): hielo en falso color infrarrojo (cian y azul, grietas), cuatro rayas de tigre rojas y anaranjadas con géiseres; tablero sobre puntales blancos y dos tramos de tubo.
- THE DESCENT / THE ASCENT: rampas dentro del tubo blanco dodecagonal (apotema 22 m), que atraviesa la corteza; huecos por cápsulas en el hielo y en el techo del vacío.
- GALLERIES: tubos colgados en el vacío (techo −95 m, galerías −225 m), con ventanas a torres y pilares a contraluz, haces de luz y niebla de altura. Dos anillos de cohetes (0,485 y 0,742), un cohete cada uno.
- FREE FLIGHT: `track.flight` + `track.flightAt/place`. Sin tablero; el eje lateral se curva sobre un arco de radio 26 m hasta ~110° (`ship.js`), con límites blandos. Tres bandas de luz, costillas parciales y una lámina casi invisible.
- Intro: Encélado entero con su penacho y Saturno en creciente, picado sobre el polo, a ras de una raya entre géiseres, ruinas anteriores a SARUS y la parrilla.
- El campeonato pasa a 12 carreras.

## CALORIS (nodo 04, Mercurio)
- `js/mercury.js`. Trazado de archivo digitalizado de la referencia de Dear, **invertido en horizontal y en vertical** (giro de 180°), ~8,2 km. Cotas −300 a −175 m: toda la vuelta va enterrada salvo la salida.
- **CALORIS SHAFT:** la parrilla está en el fondo de un pozo abierto en la superficie (fondo de 395 m de radio, cuatro terrazas de hormigón hasta el borde, anillo de luces y mástiles), a pleno sol. Las dos bocas de las galerías se abren en la primera terraza.
- **Galerías:** naves barridas en marco horizontal (no se inclinan con el peralte), con anchura, techo y abismo por tramo, limitados por el radio de curva, la distancia a otros tramos y 25 m de roca bajo la superficie. Hormigón brutalista en placas de 12 × 9 m con juntas, agujeros de encofrado y regueros; líneas de luz punteada, placas retroiluminadas sueltas, losas inclinadas apoyadas en los muros, vigas, pasarelas, tuberías, péndolas, máquinas al fondo, carteles con códigos y haces de luz desde las rejillas.
- **Tramos:** FOUNDRY HALLS · THE TURN y THE RETURN (las dos horquillas de 180°, dentro del tubo dodecagonal de ENCELADUS en hormigón oscuro: `tubeMaterial` ahora es exportable y admite tono) · COLUMN ROW · THE WELL (puente sobre un pozo vertical de 120 m de radio que sube a la superficie, con haz de sol, y baja a la niebla) · PRESS LINE · INFINITE GALLERY (la recta larga, nave alta y estrecha que se pierde en la bruma).
- **Obstáculos:** 5 columnas que atraviesan el tablero y 6 prensas colgadas hasta él (`track.obstacles`). Cada choque cuesta 1 de blindaje, frenazo y trompo (`ship.hit()`, como un cohete) y puede eliminar. La IA los esquiva (`ai.js`, reacciona antes con más nivel). Anillo de reparación antes del pozo. Las filas de esferas se apartan de los obstáculos.
- **Luz:** bajo tierra el sol se apaga al 97 % (`dimSun`), porque la sombra del techo solo cubre unos metros alrededor de la nave. Bruma de altura más densa abajo. El túnel cubierto ocupa más de media vuelta: el cálculo de «dentro del túnel» ya no usa `delta` (que daba la vuelta a mitad de pista).
- **Intro (29 s, 4 s más para enganchar el arranque del tema):** llegada desde muy lejos con el Sol llenando el plano (radio aparente ~11°, granulación triplanar), Mercurio en tránsito como un disco negro junto al limbo, amanecer rasante sobre el limbo, descenso al lado de día y aproximación por la prolongación de la recta de meta hasta el picado al pozo. El Sol se orienta con la recta de meta (51° de altura, de frente a la parrilla), así la cámara no cruza nunca por encima del pozo: el giro brusco de la primera versión (160°/s) baja a menos de 40°/s.
- **Superficie quemada:** regolito y hormigón del pozo mucho más claros, sol a 6,2 y exposición +35 % a cielo abierto (`openBoost`, se apaga al entrar en las galerías).
- **Parpadeo:** el detalle fino del hormigón (juntas, agujeros, franjas) se apaga con la distancia y las líneas de luz punteada se ensanchan a un píxel y se promedian; vigas del techo y mamparos separados de las superficies con las que coincidían.
- Música propia: *Theorbo in Motion* (`music-theorbo-in-motion.mp3`, compuesta por Dear con Gemini).
- Nodo nuevo en el Solar Map entre Venus y Nueva Itaka; los nodos pasan a ser 11 y el campeonato a 13 carreras. La primera carrera no elimina a nadie, para que el total de cortes no cambie.

## TRITON CHASM (nodo 12, sistema de Neptuno · última fase)
- `js/triton.js`. Trazado propio de Dear (sin origen en ningún circuito real), 9,3 km en 3D (8,5 km en planta), cotas −634 a +82 m. Gravedad 0,079 g.
- **Tramos:** PIT STRAIGHT sobre la llanura de hielo de nitrógeno (boxes con ventanal azul y tribuna, Neptuno a la espalda) · CANTALOUPE, eslalon por crestas y células del terreno «cantalupo» con pendientes de 35–41° · THE CHASM, trinchera, portal brutalista y descenso por una sima en la corteza de hielo de agua (dos tramos a 46° y 39°, hasta −634 m) · STRATA, túnel técnico estrecho · THE LAUNCH, rampa a 55° que sale casi en vertical y salta una grieta de 90 m · GEYSER FIELD · NEPTUNE STRAIGHT.
- **Terreno cantalupo:** células de Voronoi en dos escalas (430 y 150 m), hondonadas con bordes alzados, nudos y vetas oscuras de los géiseres; el relieve grande sigue a la pista (las células se hunden donde baja el tablero). Llanuras de nitrógeno lisas y rosadas en las dos rectas.
- **La sima:** secciones de hasta 300 m de ancho y 550 de alto, muros en estratos de hielo con labios redondeados, vetas de amoníaco y luz azul en uno de cada tres labios; fachadas brutalistas incrustadas en el hielo con ventanucos, pilares colosales, pasarelas, celosías altas, haces de luz y humo flotante. Bruma de altura muy densa en profundidad y de color claro: lo cercano oscuro, lo lejano claro.
- **Física:** `slopeG` 0,55 (la pendiente pesa la mitad), `hoverMax` 9 (en las crestas se despega mucho), `wallGrip` en la rampa (por debajo de ~330 km/h el imán no sujeta). Salto con `track.gaps` (sin caída al vacío).
- **Cielo:** Neptuno enorme (≈13° de radio aparente, a 450 km: más lejos la profundidad en precisión simple recorta fragmentos y aparecen manchas negras) al oeste sobre la recta final, con bandas, gran mancha oscura, cirros, borde cian y anillos tenues; Sol diminuto; cáscara negra de espacio delante de la cúpula (la niebla sigue usando el color claro bajo tierra) con un halo tenue de bruma sobre el horizonte.
- **Géiseres:** ocho penachos doblados por el viento junto a la salida; pasar cerca da una sacudida suave (`kind: 'shake'`).
- **Intro (~31 s):** Neptuno llenando el plano, bajada sobre el polo con los géiseres, la recta final hacia Neptuno, giro amplio sobre la horquilla y llegada por detrás de la parrilla.
- Anillo de cohetes (2) en el fondo de la sima. Nodo 12 en el Solar Map (Neptuno y Tritón en órbita retrógrada). El campeonato pasa a 14 carreras; las dos primeras no eliminan, así que el número total de cortes no cambia.

- Compuertas de esclusa (5) en el túnel técnico y la rampa de salida: se elevan al techo cuando una nave está a < 260 m y se cierran despacio tras el paso; baliza ámbar que parpadea mientras se mueven. La viga bajo el tablero sigue ya la pendiente real (antes asomaba en escalera en las bajadas/subidas). Las bocas del túnel llevan collar de hormigón y el hielo se recorta en la boca.

## VIRGIL-CTHULHU ABYSS (nodo 13, Plutón · fin de la ruta)
- `js/pluto.js` (construido sobre la base de `triton.js`). Trazado propio de Dear, 9,25 km, cotas −429 a +48 m, gravedad 0,06 g. En Belton Regio (antes Cthulhu Macula, «la Ballena»).
- **Tramos:** BELTON STRAIGHT (salida hacia el oeste, Caronte sobre la recta) · curva amplia al norte · VIRGIL FOSSAE, la fosa como corredor rápido entre paredes, bajando con ondulaciones, con respiraderos criovolcánicos (penachos fríos; pasar cerca sacude) · CTHULHU MINES, 1,5 km de galerías mineras bajo la fosa · ELLIOT RIM, salida por un portal en la pared norte del cráter (la fosa corta su borde) y curva por dentro · ELLIOT BOWL, cuenco técnico con paredes interiores y pico central · THE CLIMB, rampa a ~52° por la pared sur con salto en el borde · WHALE BACK, cierre ondulante · recta final.
- **Terreno:** llanura craterizada de tolinas (rojo profundo, pardo, naranja quemado), escarcha clara y azulada en las laderas empinadas, parches de hielo sueltos, crestas brillantes de grietas heladas. La fosa sigue el eje de la pista (fondo de 120 m, nunca por debajo de −150 m) y se prolonga hasta cortar el cráter Elliot (fondo −345 m, borde +60 m, pico central).
- **Minas:** naves enormes (hasta 210 m de ancho y 340 de alto) alternadas con galerías estrechas entibadas. Roca de hielo sucio de tolinas en bancos, escarcha en vetas y marcas de rozadoras. Filas de lámparas ámbar que se pierden a lo lejos, pórticos grúa, cinta transportadora, cabezas de tuneladora, pilares, cabinas colgadas y polvo rojizo en suspensión. Casi a oscuras: la nave del jugador lleva **foco frontal** y un resplandor de toberas más amplio (`headlight` en el circuito, `CONFIG.headlight`), y las balizas van el doble de juntas bajo tierra.
- **Cielo:** Caronte (≈4,3° de radio aparente, casquete rojizo y cañón ecuatorial), Sol diminuto, capas de bruma azul que siguen el limbo real del planeta pequeño.
- **Intro (~29 s):** Plutón con la Ballena roja y el corazón blanco bajo Caronte, bajada rasante, picado sobre el cráter Elliot con la fosa cortando su borde, y llegada por detrás de la parrilla.
- Música: *Velvet Velocity*. Nodo 13 en el Solar Map (Plutón con Caronte). El campeonato pasa a 15 carreras; las tres primeras no eliminan, así que el número total de cortes no cambia.
- Cohetes acumulables hasta 9 (`maxAmmo` en circuits.js; cada pickup +1, anillo de cohetes +3, anillo completo +2). Música: Beneath the Ninth (`ninth`).
- Bocas de las minas: collar de hormigón y recorte del terreno en la boca (como en Tritón); sin los contrafuertes inclinados que colgaban sobre el portal. Viga bajo el tablero en pendiente. Los penachos criovolcánicos se descartan si cruzan cualquier tramo de la pista.
- Terreno bajo la pista (Tritón y Plutón): sigue el peralte del tablero; en calidad ligera, 5 m de margen.

## Marte: regolito con textura (js/regolith.js)
- El suelo de OLYMPUS y THARSIS SIERRA hereda el tratamiento de Belton Regio: paleta de tolinas sobre la luminosidad de base (las coladas de basalto siguen oscuras), ruido en tres escalas, crestas claras de Voronoi y relieve por derivadas. En Tharsis, el pavimento de la ciudad lleva una capa ligera del mismo polvo sin crestas y conserva las juntas.

## ALTAIR 16 (nueva, octubre 2026)
- Sustituye a la ALTAIR de lapislázuli: modelo «Raptor» de Meshy (pico de rapaz, alas en flecha, dos góndolas con franja roja), 5,7 m. Sin el dorsal «38» del original (borrado en color, normales y rugosidad).
- Cabina en gota suavizada sobre el lomo (en lugar del lomo pintado y la aleta), con junta grafito, cubeta oscura y el piloto estándar NEXUS: se ve tras el cristal en el hangar; en carrera el cristal oscuro lo oculta casi del todo.
- Toberas de ión en las dos góndolas, barras de levitación de MANTA, nombre en esmalte rojo sobre los paneles blancos. Mismo logo (estrella sobre alas de águila) y mismas estadísticas.
- Proceso: `tools/altair_raptor.sh` (rap_retex → rap_slim → knorm → raptor → nname → lod → lite + splice).

## Plutón: bocas y llegada
- Las bocas de las minas ya no tienen un frente plano que asomaba contra el cielo: marco de hormigón solo alrededor de la boca y, encima, una cara de roca con relieve que llega exactamente a la ladera (mismo material que el terreno).
- Intro: el disco de terreno ya no aparece como un casquete negro sobre el globo (el suelo no recibe la niebla, cuyo color es el del espacio) y su borde se funde con el globo por tramado entre 9 y 13,6 km.

## Móvil: estabilidad y boost (octubre 2026)
- Tras varias carreras el móvil se quedaba congelado (la GPU se queda sin memoria y se pierde el contexto WebGL). Ahora: al cambiar de circuito se liberan las texturas del mundo y los entornos de los circuitos anteriores; si la construcción falla o se pierde el contexto, la página se recarga y la carrera continúa (campeonato, nave y puntos se guardan en la sesión). En calidad ligera se hace una recarga limpia cada 4 circuitos, en la cortinilla. Tras recargar, el menú muestra «Continuar · CIRCUITO».
- Boost táctil: un toque da un impulso de 0,9 s; mantener lo alarga. El botón muestra la energía en %, se apaga sin energía y late cuando está lleno. Las esferas verdes dicen «Energía de boost +45 %».

## SELENE (Luna): trazado en espejo y agujas
- El GLB se monta en espejo (`mirror: true`): las curvas cambian de lado y se corre en sentido contrario a ARCADIA. Los rótulos (numerales del tablero, designaciones de los monolitos, boxes) se vuelven a reflejar para leerse bien.
- `js/selene.js`: racimos de agujas habitadas a ambos lados (fustes negros escalonados con nervios, platillos de atraque con anillos cian/rosa, agujas con baliza, pasarelas iluminadas y miles de ventanucos), lejos de la pista y de las piezas del GLB.

## Correcciones de la auditoría previa a Capacitor (17-10-2026)
- Programas de shader: al cambiar de atmósfera se liberan (dispose) los materiales persistentes; ya no crecen al encadenar circuitos (medido: estable en 29–33).
- Solar Map: los arcos de la ruta se crean una vez y solo se mueven sus vértices (antes, 12 TubeGeometry nuevas por fotograma).
- Carga de GLB: lectura normal de GLTFLoader en web/app; la conversión de texturas a base64 queda solo para el visor restringido (single.html). Menos memoria pico al cargar en el móvil.
- Teclado: Espacio vuelve a activar el botón enfocado fuera de carrera; en carrera sigue siendo boost.
- Pendiente para la fase Capacitor (de la misma auditoría): salida `dist` sin single.html, fuentes locales, avisos de licencia, política de privacidad, ciclo de vida Android (pausa, Atrás, audio en segundo plano) y guardado duradero del campeonato. Bloom ligero: se deja como está (a media resolución), porque reducirlo más reintroducía cuadros parpadeantes en el móvil.

## Hangar: láminas de pilotos (noviembre 2026)
- `pilots/`: una lámina por escudería (imágenes de Dear, generadas con IA), en WebP: `<nodo>.webp` (1280 × 720) y `<nodo>-s.webp` (640 × 360), más `houses.webp` (cabecera). 41 archivos, 1,9 MB; se cargan bajo demanda, no en el arranque. El nombre es el nodo del GLB en minúsculas (`manta_9` es la nave que el juego llama X3LEE y `x3lee_11` la que llama MANTA).
- **Al elegir nave:** lámina del piloto abajo a la derecha (arriba a la izquierda en vertical) con escudería y lugar (`dock` en `lore.js`). Al pulsarla se amplía; Esc, Enter o un toque la cierran.
- **Ficha general de escuderías:** cabecera con lámina, los cuatro linajes y una tesela por escudería; pulsar una tesela lleva a esa nave. Sale la primera vez y después desde el botón «Escuderías» del hangar.
- Sustituir una lámina: mismo nombre de archivo en `pilots/`. Si falta un archivo, la lámina o la tesela no se muestran y el resto sigue igual (es lo que ocurre en `dist/single.html`).

## Restos de naves eliminadas: ya no encajan a nadie contra el muro (noviembre 2026)
- **Causa** (`resolveCollisions` en `js/ai.js`): al tocar unos restos, la nave viva se empujaba siempre hacia su propio lado. Si estaba entre los restos y el guardarraíl y no cabía, el choque la metía en el muro, el muro la devolvía contra los restos y le quitaba velocidad en cada frame. Era común a todos los circuitos.
- **Arreglo:** el lado de salida es el suyo solo si cabe entre los restos y el muro; si no, se la saca por el lado abierto (1,2 m por frame como máximo). Si no cabe por ninguno, los restos no bloquean.
- **Válvula de seguridad:** una nave que lleva más de 1,2 s por debajo de 12 m/s contra restos los atraviesa durante 2,5 s (`wreckT`, `wreckFree`). Cubre el bolsillo entre dos restos. Vale también para los rivales.
- **Prueba:** 36 colocaciones contra restos pegados al muro, acelerando desde parado, en ARCADIA, THARSIS SIERRA, CALORIS y VIRGIL-CTHULHU ABYSS. Antes: 7 de 36 atrapadas tras 8 s (ARCADIA). Ahora: 0, salida en 1,75 s como máximo; bolsillo de dos restos, 3 s como máximo.

## Esfera azul: mega turbo (noviembre 2026)
- **Qué hace:** 2,8 s de empuje propio (se pise o no el acelerador) con la punta 62 m/s por encima de la del boost; llena la energía de boost. Medido: de ~600 a ~900–940 km/h y 180–290 m ganados en 6 s. Parámetros en `CONFIG.mega` (`config.js`).
- **Dónde va** (`megaSpot` en `pickups.js`): una por circuito, en el centro, 60–120 m dentro de la recta más larga (radio ≥ 300 m, giro total ≤ 11°, sin saltos, vuelo libre, obstáculos ni rampas > 30 %; mínimo 300 m). Si cae junto a una fila de esferas, va 70 m después. Reaparece a los 4 s.
- **Por circuito** (`circuits.js`): `mega: false` la quita (CERES TRANSIT y VIRGIL-CTHULHU ABYSS, circuitos de lucha); `megaAt: <metros>` fija el sitio a mano.
- **Rivales:** van a por ella y, mientras dura (y 3 s después), no frenan por exceso de velocidad en recta; las curvas siguen mandando (`ai.js`).
- **Sitios actuales (metros desde la salida · recta):** ARCADIA 4400 · 640 | SELENE 1780 · 650 | TIPHARES 1740 · 750 | CALORIS 5800 · 1600 | NUEVA ITAKA 9842 · 510 | OLYMPUS 4392 · 560 | THARSIS 330 · 1000 | PHOBOS 5294 · 570 | EUROPA 5960 · 790 | CASSINI 5490 · 850 | ENCELADUS 8660 · 1230 | MIRANDA 6060 · 750 | TRITON 8960 · 910.

## Marco de archivo de las láminas (noviembre 2026)
- `plateDeco(d)` en `main.js` dibuja un SVG con viewBox fijo 1728 × 1028 sobre `.pframe` (misma proporción; la imagen va en 64,64 · 1600 × 900): esquinas escalonadas art déco con doble línea (la interior en bermellón), clave superior, pistas de circuito bermellón que entran en la imagen terminando en nodos, regla, abanico, viñeta y líneas de barrido tenues.
- Se usa en la lámina del hangar, en la ampliación y en las teselas de la ficha de escuderías. Trazos de 1 px a cualquier tamaño (`vector-effect: non-scaling-stroke`); el brillo bermellón es un filtro SVG único (`#pfGlow`).
- Detalle según tamaño (container queries): por debajo de 250 px, solo esquinas, marco y pistas sin brillo; desde 560 px, textos (N° de nodo y escudería en la clave; «SARUS · ARCHIVO DE PILOTOS» en vertical).
- Al cambiar de nave o al ampliar, el marco se dibuja de izquierda a derecha en 0,7 s (sin animación con «reducir movimiento»).

## EUROPA: prueba visual (rama `claude/europa-visual`, noviembre 2026)
Referencia: vídeo de Dear generado en Higgsfield. Solo afecta a EUROPA; nada de esto está en `main`.
- **Asfalto** (`deckMaterial(base, { wet })`, `dressing.js`): rugosidad variable (regueros y charcos), juntas, brillo rasante, reflejo de los arcos (`wet.rings`) y charco cálido bajo los motores de las seis naves más cercanas (`wet.ships`, lo actualiza `fx.update` en `europa.js`). El reflejo especular del sol está acotado para que no queme.
- **Arcos** (`buildRaceRings(..., { style: 'arch' })`, `rings.js`): aro ancho de acero, tres paneles de luz, abrazaderas, costillas y balizas cálidas.
- **Terreno** (`europa.js`): `relief()` añade crestas y lomos que crecen de 30 a 150 m de la pista; hielo más azul, manchas pardas y microrrelieve en la normal; agujas de hielo y arcos menores cada 300–540 m; pilares de luz suaves en el horizonte.
- **Luz** (`circuits.js`): sol 2,2 y relleno 0,4 (antes 1,15 y 0,75).
- **Júpiter**: turbulencia en los bordes de banda, filamentos, festones, óvalos y barcazas; mapa de 4096 × 2048 en escritorio.
- **`cine: true`**: desenfoque radial continuo con la velocidad (`main.js`).
- Pendiente: probar fluidez en móvil y decidir qué se lleva a `main` y a otros circuitos.

## Realismo de pista en todos los circuitos (rama `claude/europa-visual`, noviembre 2026)
- **Asfalto pulido de serie:** `deckMaterial` lo aplica en todos los circuitos que usan ese material (MIRANDA no: su pista es un camino en el regolito). Parámetros por circuito en `trackUniforms` vía `setWet(def)`: sin `def.wet`, la cantidad de pulido y el brillo rasante bajan con el cielo claro (`light.env`) y el color del brillo sale de `light.hemiSky`. `def.wet = { k, lift, sheen, ringK }` lo fija a mano (mundos polvorientos: k 0,5–0,7).
- **Reflejo de motores:** `setWetShips` (bucle principal), seis naves, con el color del propulsor de cada una. No se calcula en modo ligero.
- **Arcos:** el arco monumental es el estilo de serie de `buildRaceRings`, a escala del radio y con los paneles del color del anillo (`style: 'classic'` recupera el anterior). Cada anillo deja su reflejo en el asfalto (`setWetRings`, hasta 8).
- **Estela de velocidad:** en todos los circuitos (`cine: false` en el circuito la quita).
- **Saturno** (`saturnTexture`, CASSINI y ENCELADUS): 2048 × 1024, sin costura, bandas finas con bordes ondulados, filamentos, zona ecuatorial, cinturones, casquete norte azulado y óvalos.
- **Revisado en captura:** EUROPA, CASSINI, ENCELADUS, TRITON, ARCADIA, OLYMPUS, MIRANDA (arco). **Sin revisar:** SELENE, TIPHARES, CALORIS, NUEVA ITAKA, THARSIS, PHOBOS, CERES, VIRGIL-CTHULHU y el modo ligero fuera de EUROPA.

## Astros con más detalle (rama `claude/europa-visual`, noviembre 2026)
- **Saturno** (`saturnTexture`, `cassini.js`; lo usan CASSINI y ENCELADUS): ver apartado anterior; óvalos suavizados.
- **Urano** (`uranusMaterial`, `miranda.js`): sigue sobrio. Bandas en tres escalas con el borde ondulado, hebras tenues, casquete con collar, cinturón ecuatorial, nubes de metano en latitudes medias y limbo teñido. Brillo de día 1,7 → 1,4.
- **Neptuno** (`neptuneMaterial`, `triton.js`): bandas en tres escalas, vetas claras y oscuras, cinturón ecuatorial, halo en la gran mancha, segunda mancha con núcleo brillante, «scooter», hebras finas de cirros y crepúsculo azul. Brillo de día 1,35 → 1,2.
- **Marte desde Fobos** (`MARS_BAKE` y `marsMaterial`, `phobos.js`): provincias de basalto con borde deshilachado, cráteres a dos escalas, Tharsis con cuatro volcanes en escudo, Valles Marineris con ramal, Hellas, casquetes irregulares con surcos, bruma de polvo y filo azulado en el limbo. Mapa de 2048 px fuera del modo ligero.
- Banco de pruebas usado: una página aparte que importa los cuatro materiales y los dibuja como esferas (no está en el repositorio).

## ÍO · LOKI CALDERA (en construcción, desde el 20 de noviembre de 2026)

Diseño, decisiones y estado en `IO-LOKI.md`. Lo nuevo del motor son los **ramales** (desvíos reales con geometría propia, `js/track.js`), que sirven para cualquier fase futura.

## Rotulado de carenado de la flota (17 de noviembre de 2026)

**Por qué.** Muchas naves no llevaban el nombre, o lo llevaban tan pequeño (0,6 m sobre 6 m de nave), fino o mal proyectado que no se leía; cada una tenía su propia letra.

**Sistema común** (`tools/livery/`): una «placa de identidad» igual para toda la flota.
- Bloque de tinta oscura con el extremo izquierdo en semicírculo; dentro, un círculo con el color de la propulsión de la escudería (el único color), el NOMBRE en Michroma (la tipografía de la interfaz, engrosada para que aguante la distancia), un raíl de barra y nodos que codifica en binario el número de la nave (cada nave tiene el suyo) y el resto del nombre de la escudería con su número en IBM Plex Mono. Referencias: carteles de tinta sobre papel (barras con terminales circulares), bloques redondeados de la Bauhaus y la microtipografía editorial.
- El bloque oscuro garantiza el contraste sobre cualquier casco (cromo, nácar, blindaje con relieve).
- Va en los dos costados (lo que se ve en el hangar, en las intros y cuando un rival pasa al lado). Una placa encima apenas se lee desde la cámara de carrera (16° sobre el horizonte).
- `apply.mjs` busca el sitio: el mayor rectángulo de casco liso, igual a los dos lados, sin cristal ni emisores, con el rayo de proyección horizontal o inclinado 22–40° (55° en RAMA) para los flancos que se cierran hacia arriba. Las letras se proyectan sobre el casco real (rejilla de rayos), separadas 8 mm.
- Un atlas para las 20 placas (2048×2560; 1024×1280 en ligera) y un único material «FLEET | Name livery»: un solo programa de shader para toda la flota (antes, uno por nave).
- WOLFEN y BERLIN no llevan placa: ya tienen el nombre enorme pintado en la textura original.
- **Revisión de Dear (18 de noviembre):** en SCUBA, NEXUS, MANTA, X3LEE, HUE-MING, VEGA, RAMA, CERBERUS, ORION, PHANTOM y ANTARES la placa caía sobre la cabina o en mal sitio; vuelven a su rótulo original (`skip` en `OVERRIDE`; la flota se regeneró desde la versión anterior al rotulado). Llevan la placa nueva: ILION, THULE, CALIBUR, PRIME-EX, ADAX, UBIK, ALTAIR, VOSTOK y SEILATOR. La colocación automática no basta para cascos complejos: una próxima versión debería colocar cada placa a mano.
- Los sitios elegidos quedan en `tools/livery/spots.json`; la flota ligera usa los mismos (`SPOTS=`). Ajustes por nave en `OVERRIDE` (`apply.mjs`).
- Regenerar: desde una carpeta con @gltf-transform, sharp, gl-matrix y opentype.js, `F=ships45.glb OUT=… SAVE=tools/livery/spots.json node livery/apply.mjs` y luego `LITE=1 SPOTS=tools/livery/spots.json F=ships45_lite.glb OUT=… node livery/apply.mjs`. Las tipografías TTF salen de `fonts/` (woff2 → ttf con fontTools).
- Visor de la flota sin el juego: `tools/view/fleet.html?f=/ships45.glb&views=hangar,hangarL,chase`.

**SEILATOR VANGUARD.** La escudería de Plutón pasa a llamarse SEILATOR (nombre corto) / SEILATOR VANGUARD (escudería). El identificador interno sigue siendo `SAILETOR_22` (nodo del GLB, láminas, preferencias guardadas).

**SENATOR (2 de diciembre de 2026).** SEILATOR pasa a SENATOR / SENATOR VANGUARD (`fleet.js`, `lore.js`; el nodo sigue siendo `SAILETOR_22`). Librea sobria con `tools/senator.mjs`, aplicada sobre la flota ya montada (no necesita el modelo original): acentos naranja → negro satinado; el cromo oscuro pasa a grafito satinado (metal × 0,4, rugosidad ≥ 0,59, barniz 0,3); un 45 % de las celdas 3D alargadas (0,26 × 0,11 × 0,11) vuelven negro mate los paneles blancos, con bordes duros; líneas discontinuas longitudinales (|z| 0,135 y 0,3) y transversales (x −0,3 y 0,38) que invierten el color de debajo; los hombros traseros llevan una lámina nueva solo en grafito (bloques escalonados, discontinuas, dorsal 22); en el atlas de placas solo se repinta el recuadro de esta nave. `SEED=` cambia el reparto aleatorio. Pendiente: lámina del piloto (el traje dice SAILETOR) y logo (anillo naranja). Lore nuevo (petición de Dear): transporte de los cargos oficiales del sistema solar en apoyo de la colonia de Plutón; modelo CONSUL (antes SPINNAKER), clase EQUILIBRADA / TRANSPORTE OFICIAL.

**CALORIS · relieve de la INFINITE GALLERY (2 de diciembre de 2026).** En `mercury.js`, tras barrer los muros: cada placa de 12 × 9 m del hormigón (la rejilla del shader: juntas cada 12 m de recorrido y cada 9 m desde el fondo) sale hacia la pista 0–1,05 m, mezclando azar por placa y manchas de 6 × 3 placas. Solo caras frontales y cantos donde dos vecinas difieren (≈19.000 triángulos, malla «CALORIS | gallery relief», material CW). Tope de 0,55 m en las filas con tuberías; los carteles de la galería se separan 1,2 m del muro. `G6[i].inf` marca las muestras de la galería.

**Atmósfera industrial y siluetas (2 de diciembre de 2026).** Referencias de Dear: bruma dorada saturada por la luz, sol que quema la bruma, torres-pila recortadas a contraluz. OLYMPUS, THARSIS e ÍO cambian `atmosphere`, `light` y `grade` en `circuits.js` (ÍO pasa a tener bruma de azufre roja por licencia artística). `js/skyline.js` (clave `skyline` del circuito, llamado en `buildGenerated`): torres de cajas fusionadas —columnas, remates, antenas con luz roja, aletas en escalera, grúas— en un anillo lejos del trazado, cargado hacia el sol; 45–64 torres, 25–37 mil triángulos, una malla y dos materiales; la niebla las funde con el cielo.
**THARSIS · recintos acristalados.** El público queda tras cristal: fachada del pretil al alero en las tribunas (`glassMaterial`, montantes cada 6 m), cúpulas en las plataformas flotantes y galería cerrada en la terraza de la nave-palco. Vidrio reflectante tintado con perfilería dibujada por UV.
**CALORIS · relieve en todas las naves.** El relieve de placas vale ya para toda muestra `hall`/`tunnel`, profundidad 0–2,1 m (pedido: el doble), en la banda de 40 m bajo el tablero a 90 m sobre él (ligera: 48 m); ≈60.000 triángulos.

**Ronda del 2 de diciembre (tarde).**
- **UBIK → CENTAURO** (CENTAURO INDUSTRIES; los centauros, cuerpos helados entre Júpiter y Neptuno). `tools/renombra.mjs` repinta solo el recuadro de la nave en el atlas de placas y quita el «UBIK» modelado («UBIK | Silver stencils»). Nodo interno sigue `UBIK_15`. Pendiente: la lámina del piloto lleva «UBIK» en el traje y el logo es una U.
- **PRIME-EX → PRIME-X** (textos, placa con `tools/renombra.mjs`, nodo `PRIMEX_5`).
- **MIRANDA:** junto a la recta de salida el terreno del vacío saltaba a la meseta del otro lado (cota +900) y levantaba un muro con vetas que tapaba Urano. Ahora: a menos de 2,5 km de la pista el vacío sigue siendo vacío, la pared lejana no se tiende ahí, el círculo del vacío se calcula para contener el borde cercano y la meseta lejana queda a −350 m (bajo la pista). Paredes de roca en triplanar (sin remolinos).
- **ÍO:** suelo por píxel (antes, color por vértice cada ~40 m: manchas grandes repetidas) y vetas finas de azufre en las paredes, con proyección según la orientación del muro.
- **Cristales de cabina:** tabla `GLASS` en `ship.js` (oscuridad, tinte, opacidad, rugosidad, metal) por nave; los cristales ya no entran en la paleta de la versión ligera (salían opacos y claros).
- **NEXUS:** junta negra continua alrededor de la cúpula (`tools/nexus_gasket.mjs`, contorno buscado con rayos).
- **WOLFEN:** espolón rompehielos facetado en el morro (`tools/wolfen_ram.mjs`): funda ceñida al casco por rayos, nervios, espina y quilla en cuchilla, punta +0,38 m; acero con arañazos y golpes (+ desgaste de WOLFEN). Largo total 6,46 m.

**Comprobación de reconstrucción (2 de diciembre).** Los 16 circuitos construidos dos veces en la misma sesión, en orden inverso, dan el mismo trazado (puntos, longitud, centroide). El desplazamiento que vio Dear en MIRANDA no sale de reconstruir el circuito; queda abierto.

## Físicas v2 y cohete de doble impacto (16 de noviembre de 2026)

**Por qué.** Las naves ya tenían estilo propio (respuesta, agarre, masa, inclinación), pero la masa solo afectaba a la flotación y a los choques, y V/A/M movían la punta, el empuje y el giro en márgenes del 4–13 %. Al volante se parecían demasiado.

**Qué cambia** (todo en `statsFor`, `fleet.js`; PRIME-EX, 4·4·4 y masa 1, queda igual y sirve de referencia):
- Punta 164–176 m/s (antes 166–174), empuje 66–80 m/s² (antes 68–77), giro ×0,92–1,10 (antes 0,95–1,085).
- La **masa** manda en la inercia: frenada (`brake` 55–79), deceleración al soltar gas (`coastDrag`), retardo del empuje (`spool`: el empuje sigue al acelerador con retraso, `ship.push`), cuestas (`slopeK`), despegue en crestas (`liftK`), altura de flotación (`hover` 1,15–1,45), giro a alta velocidad (`turnHigh`) y reacción a un cohete (`hitKeep`, `hitStun`).
- `turnLow` sale de la respuesta de la nave: las nerviosas giran más a baja velocidad.
- `slideDrag`: llevar el morro cruzado frena, mucho a las naves de agarre y casi nada a las derrapadoras (WOLFEN).
- La IA usa los mismos parámetros (frena suponiendo 46 m/s², por debajo de la frenada de cualquier nave).

**Comprobado por simulación** (`/tmp/work/phys.py`: vuelta en solitario de las 22 naves con la IA en OLYMPUS y ARCADIA, antes y después): ninguna se sale ni golpea más los muros; las vueltas se alargan un 0,2–2,5 %. El tacto real solo se puede juzgar jugando.

**Esfera púrpura (cohete de doble impacto).** Una por carrera; en cada salida ocupa el sitio de una roja distinta (`Pickups.placeHeavy`): 85 % de las veces en un carril lateral, nunca en las dos primeras filas ni junto a la azul. Al cogerla, el siguiente cohete es el pesado (`ship.heavy`). Lleva dos cargas: golpea al blanco y sigue hacia la nave siguiente (hasta 320 m); si no hay ninguna, las dos cargas estallan en la misma nave (dos puntos de blindaje, `ship.hit(2)`). Reaparece a los 45 s. La IA solo va a por ella si es agresiva y no lleva cohete. Mandos: `CONFIG.heavy`. Usa los mismos programas de shader que el cohete normal (cero compilaciones en carrera, medido).

## Pista: casco y señalización (16 de noviembre de 2026)

- **Sección del tablero** (`js/deckprofile.js`): `DECK_SOLID` para planetas y lunas (hombro exterior de 3,6 m por fuera del muro, costado que baja 7,2 m, quilla en V a 9,6 m) y `DECK_THIN` (la losa de 1,7 m) para CERES y CASSINI. Los puntos del perfil van duplicados para que las aristas salgan vivas.
- **Señalización** (bloque «Señalización de pista (v2)» de `deckMaterial`, `dressing.js`): tiras de LED en los bordes con un pulso que avanza, dos raíles de energía con flujo y nodos, flechas de sentido en las rectas, galones luminosos antes de curva, travesaños cada 100 m, retícula hexagonal grabada (no en ligera) y casco oscuro despiezado con líneas de luz. Usa `aTrack` (s, x, h, máscara de curva); el casco se distingue por `h < -0,3` o `|x| > 16,6`. Colores y brillo por circuito: `paint` en `circuits.js`.
- **Tipografías en local** (`fonts/`, SIL OFL 1.1): Michroma e IBM Plex Mono como `@font-face` en `index.html`; `build.mjs` copia la carpeta. El juego no hace ninguna petición externa.
- **Plan general y relevo:** `PLAN-MEJORA.md`.

## Repaso visual de las fases antiguas y de Marte (16 de noviembre de 2026)

- **Intro sin atravesar el terreno** (`EagleFlight.avoidTerrain`, `camera.js`): al montar la intro se recorre la trayectoria con rayos contra el escenario; donde la cámara queda enterrada (lo primero que hay encima es el reverso de una superficie que mira hacia arriba) se eleva con entrada y salida suaves. No actúa bajo techos (túneles, cuevas). En ENCELADUS la cámara pasaba hasta 217 m bajo el hielo entre los segundos 7,4 y 9. Resultado en caché por circuito (`G.liftCache`).
- **THARSIS SIERRA · mapa de ciudad** (`buildCityMap`, `tharsis.js`): textura de 2048² (1024² en ligera) que lee el material del suelo. R: distancia con signo al borde de calle; G: al solar de cada edificio; B: sombra arrojada (sol bajo, hasta 780 m); A: eje de calle. La red es un árbol de expansión mínima entre edificios más enlaces a vecinos; las troncales se ensanchan según cuánta ciudad cuelga de ellas. Son campos de distancia: el borde sale nítido de cerca. Las losas quedan solo en el recinto del estadio.
- **Relieve de Marte** (`marsRelief`, `regolith.js`; atributo `aRel` en las mallas de terreno): cráteres con borde y eyecta a dos escalas, dunas y frentes de colada en la geometría, y su tinte en el shader (fondos oscuros, bordes claros). En OLYMPUS, sol a 0,15 rad (antes 0,075) y más fuerte frente al ambiente, menos bruma, y una base de apoyo (cúpulas, depósitos, mástiles, plataforma y conducción; mallas `base_*`).
- **ARCADIA y SELENE · detalle de superficie** (`detail.js`): todo material estándar liso (sin textura ni shader propio) recibe despiece en paneles, registros, suciedad, variación de pulido y relieve por derivadas, en coordenadas de mundo. `?nodetail` lo desactiva. `userData.noDetail` excluye un material.
- **SELENE:** suelo lunar nuevo (`basaltMaterial`: mares, cráteres a tres escalas con rayos, relieve), el «mar» pasa de espejo negro a llanura de basalto, luz de Tierra azulada de relleno.
- **NUEVA ITAKA:** prado más claro con flores y sombras amplias, copas con tinte por árbol y relleno propio, sombra de contacto bajo cada árbol (`treeShade`, una malla instanciada).
- **GLSL:** `patch` es palabra reservada en GLSL ES 3.0; no usarla como nombre de variable (dejó la isla de ITAKA sin dibujar).

## Fluidez en carrera (16 de noviembre de 2026)

Medido con `renderer.info` en carrera, calidad completa, sin GPU (órdenes de dibujo y triángulos son reales; los fps no).

- **Tirones (causas encontradas):**
  - *Luces colgadas del modelo.* La luz de motor del jugador colgaba del modelo, que parpadea 12 veces por segundo tras cada golpe: el número de luces de la escena cambiaba y three.js recompilaba o reasignaba el shader de todos los materiales (30 programas nuevos la primera vez). Ahora las luces van en `lightRig`, siempre visible, y se apagan con la intensidad. **Regla: nunca ocultar ni crear luces en carrera.**
  - *Calentamiento incompleto.* `renderer.compile()` contra la pantalla no sirve para lo que se pinta en el compositor (otro espacio de color): solo cuenta el fotograma dibujado por `composer.render`. Ahora ese fotograma incluye todo lo oculto de la escena y el material de solo sombra. La película de los anillos (`rings.js`) se compilaba al cruzar el primero.
  - *Vaivén de resolución.* La resolución adaptativa subía y bajaba sin memoria (cada cambio reasigna los búferes).
- **Carga sostenida:**
  - N8AO redibujaba todos los transparentes (`transparencyAware`): ~250 órdenes de dibujo. Desactivado (`autoDetectTransparency = false`).
  - Estelas de motor: una malla por tobera (58) → una sola malla (`EngineTrails`).
  - Efectos de motor de rivales por distancia (`Ship.setFx`): completos cerca, solo destello lejos, nada detrás de la cámara o a más de 420 m.
  - Presupuesto de naves completas (`MAX_FULL` 7; 4 en ligera): en pelotón entraban 14–21 enteras.
  - Sombra de rivales por su LOD (`setShadowProxy`, material `SHADOW_ONLY`) a más de 28 m.
  - Ciudad de THARSIS: de ~430 mallas (celdas de 1,6 km) a una docena.
  - De la rama de la auditoría del día 11, ahora integrada: naves en paleta, mundo troceado (`chunks.js`), ILION y CALIBUR aligeradas en ligera, táctiles en ligera.
- **Regulador de fluidez** (`adaptRes`, `GOV_STEPS`, `?nogov` lo apaga): ventanas de 1 s; por debajo de ~49 fps baja un escalón (rivales, resolución, AO, más resolución, decorado); tras 25 s holgados prueba a subir y, si no aguanta, espera el doble. Recuerda el escalón en `localStorage` (`srs-gov`). `?debug` muestra «fluidez n/N».
- **Resultado (mediana / percentil 95 de órdenes de dibujo; triángulos):** ARCADIA 778 / 961 → 284 / 423 (1,31 M → 0,99 M); THARSIS 1.189 / 1.498 → 426 / 572 (2,87 M → 2,25 M); EUROPA 1.040 / 1.325 → 438 / 565 (2,61 M → 2,02 M); TRITON 826 / 1.048 → 475 / 645.
- **Canal beta:** cada push a `claude/**` o `beta/**` se publica en el canal `beta` de Firebase (`.github/workflows/beta.yml`); la versión en vivo no cambia.

## Cámara de las intros (noviembre 2026)

- **Fallo de origen:** `EagleFlight` repartía el tiempo linealmente por tramo sobre una curva paramétrica, así que la velocidad saltaba en cada clave (frenazos) y el giro daba tirones. Medido con `G.intro` a 60 fps: en ARCADIA la aceleración punta pasaba de 8.585 a 781 m/s² con el arreglo; EUROPA 6.204 → 273; SATURN 10.327 → 746; tirón de giro 4.415 → 400–900 °/s².
- **Arreglo** (`js/camera.js`): Hermite cúbico en el tiempo con velocidad compartida en cada clave (limitada a 2× el tramo más lento), giro amortiguado con tope de 130 °/s (se libera al llegar a la parrilla; con `dt = 0` no hay retraso) y vuelta final a la nave más pausada (la intro dura 1,2 s más). Las claves de cada circuito no cambian.
- **Carga de dibujo en la intro:** el calentamiento ya evita compilar o subir nada durante la intro (medido: 0 programas, texturas o geometrías nuevas). El pico real era la llegada a la parrilla, con 10–17 naves completas a la vez (2,3–2,7 M de triángulos, 800–1.000 llamadas). En la intro el umbral de LOD de naves se acorta (`INTRO_LOD` 0,45; 0,7 en móvil; `?ilod=1` lo desactiva): 1,1–1,85 M de triángulos y ~650 llamadas.

## AKO v2: la cabina es el bloque superior (29 de noviembre de 2026, petición de Dear)
- Se retira la cabina tándem (cristal negro, tres bandas y dos raíles). El bloque superior central se prolonga hacia delante hasta donde empezaba la cabina (x = −0,625 en coordenadas del modelo) con su misma altura de techo (0,30) y laterales algo inclinados; su cara frontal inclinada es el visor de la tripulación (cristal negro sobre marco grafito). Laterales con franja amarillo azufre y zócalo grafito; textura propia de paneles, registros y tornillería (`tools/ako_v2_cabina.py`, `tools/ako_v2_textura.py`, sobre `work/ako_research.glb`).
- Integrado con `addship` (S = 2,3), `lod.mjs ONLY=AKO_23`, `mid.mjs` (completa y ligera) y `addlite`. `lite.mjs` ya no procesa `MIDS`.
- **v2b, cabina escalonada (Dear: la arista frontal se veía tosca):** el tramo delantero baja un escalón hasta la altura de la franja amarilla (techo 0,216), es un 10 % más estrecho y su visor arranca algo más atrás (pie en x = −0,585, arista en −0,405); una cara de escalón en grafito (−0,245 a −0,205) sube al bloque trasero, que conserva la altura de 0,30. Franja amarilla propia en el tramo bajo (0,168–0,184). Las texturas repetidas que dejaba `addship` se unifican con `dedup` de texturas.
- **v2c (Dear, mismo día):** el bloque alto arranca sobre la «A» del rótulo lateral (pie del escalón en x = −0,085) y su cara se inclina hacia atrás (arista en −0,03); esa cara es una segunda luna de cristal negro con los cantos blancos del bloque. Visores laterales en dos tramos (paralelogramos inclinados como el visor, marco grafito). Cubierta del tramo bajo con panel de IA (pantalla emisiva cian, `tools/ako_v2_panel_ia.py`), dos rejillas de 11 lamas, pilotos de posición rojo (babor) y verde (estribor), fila de estado rojo-azul-verde y tira de luz cian al pie de la luna alta (`KHR_materials_emissive_strength` 3,2 en pilotos y 1,7 en la pantalla). Integración: los laterales bajan con un faldón grafito abocinado hasta el casco (antes quedaban hasta 4 cm al aire sobre los hombros del fuselaje). Franja amarilla fina bajo los visores y alta en el bloque trasero.
- **v2c publicada en main** el 29-11 (copia previa en `estable/2026-11-29-antes-de-publicar-ako-v2c`). **v2d publicada** el mismo día (copia de la v2c en `estable/2026-11-29-ako-v2c`).
- **v2d (Dear: lunas sin reflejo y piezas grises sin textura):** el marco del visor y el faldón pasan al blanco del casco con la textura nueva del módulo (`tools/ako_v2_textura.py`, 2048 × 1024: juntas negras, registros, cebreado amarillo/negro, rótulos, suciedad en los bajos); material casi sin metal (0,03 / rugosidad 0,42) como el casco, que con 0,35 de metal se veía gris. Lunas con textura de reflejos pintados (cielo arriba y dos barridos diagonales), metal 0,3, rugosidad 0,06 y barniz (`KHR_materials_clearcoat`); antes, sin textura, entraban en la paleta de colores lisos y se veían planas. Canto negro alrededor de cada luna y franjas amarillas ribeteadas en negro (bajo los visores y en el bloque alto).

## Llamas hacia atrás y vela de iones de AKO (29 de noviembre de 2026, Dear)
- **Las llamas de todas las naves apuntaban hacia delante.** El cono se trasladaba al revés antes de girarlo (`ship.js`, `buildExhaust`): crecía hacia +Z, que es el morro, y quedaba metido en el casco. Solo asomaba por delante en el boost (los «cilindros del frontal» que Dear veía parpadear) y el sombreado a lo largo de la llama no funcionaba (`vL` siempre ≤ 0). Ahora la base está en la tobera y la punta atrás; medido en carrera: la llama apunta contra la marcha.
- **AKO, vela de iones** (`fleet.js`: `sail: true`): además de la llama, cada una de sus cuatro toberas suelta un abanico de luz plano que se abre hacia atrás, orientado hacia fuera desde el eje de la nave (forma una X). Filos vivos, nervios a lo largo y onda que corre; crece con la potencia y el boost. Sigue la misma visibilidad por distancia que las llamas.

## Mallas ligeras en las intros y salida del pozo de TRITON (29 de noviembre de 2026, Dear)
- **Naves en baja resolución en las intros** (`updateLods`, `main.js`): la distancia equivalente por zoom estaba invertida (se dividía por el zoom en vez de multiplicar): con los planos cerrados de las intros (40–55°) una nave a 70 m contaba como si estuviera a 110 m y pasaba a malla ligera ocupando 60–70 px de alto (a 540 px). Corregido; además, en la intro la nave completa llega a 32 m (antes 12,6) y la intermedia a 150 m (antes 100), con el mismo tope de naves completas. Medido en TRITON y ARCADIA: la malla ligera más grande en pantalla pasa de 69 a 26 px y la intermedia más grande de 324 a 142 px.
- **TRITON, salida del pozo junto a la grieta del salto** (`triton.js`): el portal de salida quedaba al fondo del hoyo de la rampa de 55° y sus losas (hasta ~50 m, medidas desde la cota natural) asomaban en ángulos raros sobre la nieve. Se retira (queda el de entrada) y los muros y el techo del pozo, en sus últimos 160 m, no pasan por encima del hielo recortado.
- **Láminas de piloto** de AKO y EOS (`pilots/ako_23*.webp`, `pilots/eos_24*.webp`); AKO retratada en su base de Tritón.

## Llamas que parpadeaban sin boost (29 de noviembre de 2026, Dear)
- **Causa:** los rivales piden boost en recta pero, al pasar de su ritmo, sueltan el acelerador (1 / 0,35 / 0); el boost exige acelerador, así que se encendía y apagaba en fotogramas alternos. La potencia del motor saltaba de 0,94 a 0,42 y vuelta, y la llama (núcleo y penacho: cilindros) se alargaba y encogía delante del jugador cuando iba detrás de ellos sin boost.
- **Arreglo:** `ai.js` corta el boost cuando el piloto suelta el acelerador en vez de reencenderlo; `ship.js` (`updateEngine`) da inercia visual a la llama (`powerVis`, subida 7/s y bajada 5/s; el largo del boost sigue al valor suavizado `uBoost`); las partículas de iones (`main.js`) usan la misma potencia suavizada. Medido en ARCADIA: ninguna nave alterna ya la potencia entre fotogramas.

## Mallas ligeras en la parrilla y halo de los anillos (29 de noviembre de 2026, tras la prueba de Dear)
- **Política de niveles de las naves:** la versión que corregía las mallas ligeras a pocos metros (malla ligera solo cuando la nave ya es pequeña, `FAR_D`, nunca por presupuesto; el regulador pasa de completa a intermedia) se había quedado sin publicar; la publicada el 28 seguía con la del 27 (`MID_D` 55 m, tope de 14). Recuperada en `updateLods` (`main.js`). Medido en ARCADIA: sin regulador, ninguna malla ligera a menos de 64 m delante de la cámara en la intro, la parrilla y la carrera; con el regulador al mínimo, a 50 m en la intro y 68 m en parrilla y carrera.
- **Mallas ligeras de AKO, EOS y ADAX** (`tools/lod.mjs`): AKO y EOS salían blancas (su casco tiene textura emisiva y el horneado tomaba el factor emisivo como color de toda la pieza); ahora color base × textura + emisión × su textura, muestreado por superficie (interior de cada triángulo repartido por área) y no por vértice. `ONLY=…` rehace solo esas naves; `LAYOUT=separate` para la ligera. Material de la malla ligera con menos metal (0,15): las naves claras salían grises y azuladas.
- **Halo de los anillos:** se recupera tal como estaba (a Dear le gustaba el resplandor al cruzarlos: profundidad y ritmo en los tramos largos).

## Fluidez y repaso de fases (29 de noviembre de 2026, segunda tanda)
- **Cabinas sin transmisión** (`ship.js`, todas las fases): 12 materiales de cabina de la flota completa usaban transmisión; con una sola en pantalla three.js vuelve a dibujar toda la escena opaca en una textura aparte en cada fotograma. Ahora cristal ahumado con barniz (la ligera ya lo hacía). Medido en TIPHARES en un punto con naves cerca: 397 → 259 llamadas, 2,5 M → 1,4 M triángulos.
- **TIPHARES** (`tiphares.js`): el relieve y la pendiente del mar de nubes se calculan una vez en una textura repetible (512², 7,3 km) en vez de 25 octavas de ruido por píxel. Las ~1.500 esferas de cúmulo lejanas («burbujas amarillas») se sustituyen, a petición de Dear y con su concepto de *Cortesía del tiempo*, por 170 bancos de cúmulos en planos con autosombra horneada (cima dorada, base rosada, borde a contraluz). Hojas de 8 caras. Bruma de altura 0,00011 → 0,00008. Coste medio por fotograma sin GPU: 925 → 636 ms; peor punto 1.552 → 770 ms.
- **CERES** (`ceres.js`): las ~2.000 rocas del enjambre, en celdas de 2,6 km con versión cercana (720 triángulos) y lejana (320) elegida por distancia en `fx.update`; la cámara descarta las celdas fuera de cuadro. Coste medio sin GPU 1.772 → 1.095 ms; peor punto 4.116 → 1.596 ms.
- **CALORIS**: aviso de dificultad al empezar la cuenta atrás (`warn` en `circuits.js`, banner en `endIntro`).
- **NUEVA ITAKA** (`itaka.js`): árboles con volumen (pino de tres conos y frondoso de dos copas, facetados, ~40 triángulos) en vez de tres planos cruzados; caminos de tierra en el shader del prado; sede de SARUS junto a la salida (7 pabellones con bandas de vidrio y ventanas encendidas, torre de control con anillo de luz; el bosque los respeta); cúpula y tubo de rejilla más tenues.
- **TRITON** (`triton.js`): el disco exterior de terreno se curva hasta posarse en la esfera de Tritón (antes quedaba plano por encima y se veía como una tapa); el brillo del horizonte sigue el horizonte real según la altura de la cámara (en la intro flotaba como una franja gris).
- **PLUTO** (`pluto.js`): en paredes empinadas el ruido del terreno se proyecta sobre la pared (biplanar) y las grietas solo van en lo llano: la fosa ya no parece una tela estirada; el globo tiene solo tolinas alrededor del polo, bajo el disco de la carrera.
- **OLYMPUS** (`mars.js`): remolinos de polvo con silueta blanda, la mitad y más tenues (se leían como cuñas blancas); la intro arranca mirando al borde de la caldera y al cielo.
- **CASSINI** (`cassini.js`): sombra de Saturno sobre la lámina de los anillos y cara en contraluz.
- Pendiente: el «suelo» de partículas de CASSINI sigue leyéndose como un plano; en PHOBOS las laderas medias aún estiran algo la textura de arriba.

## Revisión de las 16 fases y primeros arreglos (29 de noviembre de 2026)
Barrido sin GPU de las 16 fases (intro con su bucle real, 12 puntos de la vuelta y 75 s de carrera con piloto automático; órdenes de dibujo, triángulos, programas nuevos y errores). Ninguna fase da errores ni compila programas en carrera. Informe completo en el documento del proyecto `claude/revision-fases-2026-11.md`.
- **Arcos de anillo** (`rings.js`, todas las fases con anillo): al cruzar el arco, los paneles de luz quedaban a pocos metros de la cámara y el resplandor dejaba la imagen en blanco (medido en EUROPA: brillo medio 187 → 139 sobre 255, sin velo). Los paneles se apagan de 80 a 12 m de la cámara y la lámina de luz de 48 a 6 m.
- **Urano** (`miranda.js`): la cara nocturna era un disco negro; ahora con una luz tenue de anillos y lunas (6,5 % del color).
- **ARCADIA, cubos en el mar** (`main.js`): el mar cubre las placas bajas de la cuenca y 96 bloques de servicio (`LAND | utility block`) quedaban flotando o asomando sueltos del agua. Se retiran al montar el circuito los que están sobre suelo sumergido.
- **ARCADIA, ciudad** (`facadeMaterial`, `landscape.js`): tres familias de edificio por semilla en vez de cajas pastel iguales: torres de vidrio oscuro y reflectante con forjados claros y montantes, bloques de color con ventana corrida por planta, y el casetón op-art de antes. Las bandas se funden con la distancia (sin moaré). Sin geometría ni llamadas nuevas.
- **SELENE, ciudad** (`lunarFacadeMaterial`): la textura del GLB teñida de naranja se leía como corcho; ahora grafito oscuro con ventanas por plantas (3,4 m) y crujías (2,2 m), cálidas y algunas frías, que de lejos se funden en un brillo tenue.
- Comprobado que la intro de MIRANDA no es negra: el negro de la primera captura era un artefacto de la prueba (la textura del prólogo carga entre fotogramas).

## CERES: contra la roca en los saltos y portada nueva (29 de noviembre de 2026)
- **Fallo (Dear):** al salirse del tablero en THE DROP, la nave caía siguiendo la pista, atravesaba la corteza de Beta y aparecía dentro de la geoda, junto a la hélice del doble giro. Reproducido sin GPU: 2 de 5 caídas de prueba cruzaban la roca (27 fotogramas) y entraban en la geoda (33–35).
- **Arreglo:** `track.rockAt(p)` (`ceres.js`) dice si un punto está dentro de Alfa, Beta (la geoda cuenta como roca: solo se entra por el túnel) o Gamma (recortada delante del labio de la cumbre igual que su malla, `shapeGamma`). `ship.js` lo consulta en el aire fuera del ancho del tablero y durante la caída; si toca roca, `crashRock()`: eliminada en el acto. `main.js` (`fallEvent 'rock'`): cuatro explosiones, estruendo, sacudida y aviso «Eliminado · Contra la roca» (o «X eliminada · contra la roca» si es un rival cercano).
- **Comprobado:** ningún punto de la trayectoria legal de los dos saltos (todo el ancho, de 0,3 a 14 m de altura) cuenta como roca; los saltos sin roca debajo siguen terminando en reaparición.
- **Portada:** `cover-title.webp` (1586 × 992, 231 KB) y `cover-title-sm.webp` (1024 × 640, 111 KB), de la imagen de Dear «SARUS · Orbital Velocity»; sustituyen a los JPG (406 KB a igual resolución y algo menos de calidad medida). Encuadre `center 30%` para no cortar el logo en pantallas panorámicas. Original en `store/sarus_portada_union_series.png`.

## Cinco arreglos tras la prueba de Dear (28 de noviembre de 2026)
- **AKO más pequeña** (escala 2,65 → 2,3, un 13 %): perdía la sensación de velocidad. Índice de tamaño 0,99.
- **AKO, «cilindros de luz» que parpadeaban:** el penacho de las dos toberas altas llegaba hasta la cámara de persecución y el plano cercano lo cortaba en dos cilindros que parpadeaban con el vaivén. Ahora la llama (núcleo y penacho, `ship.js`) y las estelas de motor (`EngineTrails`, `fx.js`) se apagan a menos de 2–7 m de la cámara, en todas las naves. Además, los discos luminosos de AKO estaban a la altura de la placa del fondo de cada tobera (z-fighting): ahora van delante de ella, cerca de la boca (x 0,915 / 0,925 del modelo) y algo más estrechos que la pared.
- **EOS, aros sin luz:** el aro de neón (`EOS_Hover`) se veía casi blanco de día. Ahora lleva también un aro por debajo del ala y halos aditivos encima y debajo de cada ventilador (material `EOS_Hover Halo`, textura de anillo suave).
- **Mercurio (CALORIS), «trozo de pilar» en la boca del túnel:** las rejillas de luz del techo (celdas de 12 × 9 m pintadas en el shader del hormigón) caían en el túnel bajo de las bocas (techo a 17 m) y una, a pocos metros y en la faceta inclinada de la bóveda, parecía una losa suelta. Ahora no hay rejillas con el techo por debajo de 32–52 m (atributo `aLow` en `sweepHall`).
- **Encélado, esfera negra en la intro:** la cara nocturna de Encélado era casi negra (0,6 % de luz). Ahora recibe la luz de Saturno (cálida, hasta un 30 % del color del hielo en toda la cara nocturna) y el hielo tiene un brillo especular suave; la cara nocturna de Saturno, con la luz de los anillos, pasa del 1,2 % al 6 %. (Probé también un corte circular exacto entre la esfera y el terreno fino: dejaba ver más el borde dentado del terreno y lo descarté.)

## Mallas ligeras solo cuando la nave ya es pequeña (28 de noviembre de 2026)
Dear, tras probar el fin de semana: mallas ligeras muy visibles cerca de la cámara en la parrilla y en carrera. Causa: la primera política de tres niveles (27) recortaba con un tope de 14 naves dibujadas (en la parrilla hay 23 rivales), pasaba a malla ligera a partir de 55 m (antes 85) y el regulador encogía esa distancia ×0,62 (34 m) o a 26 m en el nivel más bajo. Las mallas ligeras eran las mismas de siempre.
Ahora (`updateLods`): malla ligera solo a más de `FAR_D` (100 m; 60 en ligera; ×0,8 con el regulador al mínimo), sin tope de naves en completa (12 en ligera); completa a menos de `MID_R` y dentro del presupuesto; el regulador y la intro ahorran encogiendo el radio de la completa (intermedia en su lugar), nunca acercando la malla ligera.
Medido en ARCADIA, contando mallas ligeras delante de la cámara a menos de 60 m (35 m en ligera): publicada el 27 → corregida. Intro 33 % → 0; parrilla (cuenta atrás) 100 % de los fotogramas → 0; carrera 8,7 % → 0; con el regulador en su paso «lod» 60 % → 0 (la más cercana, 37 m → 103 m); con el regulador al mínimo 51 % → 0 en carrera (19 m → 68 m). Antes de este chat (24 nov.) también había: parrilla 100 %, carrera 18 %. Coste en completa: triángulos de naves por fotograma, mediana 373k → 99k y p95 477k → 340k respecto a la versión anterior al chat; llamadas de dibujo p95 89 → 162 (las intermedias van por material). Ligera: p95 123k → 71k, llamadas iguales.

## Nivel intermedio de las naves (27 de noviembre de 2026, rama `claude/lod-intermedio`)
Tres niveles por rival: completa, **intermedia** (~9k triángulos; 5k en la flota ligera) y malla ligera de LODS (1,8k, color en vértices).
- **Datos** (`tools/mid.mjs`): solo índices. Cada pieza de más de 300 triángulos lleva una gemela con índice simplificado (meshopt, respeta costuras de UV, error 0,03) que comparte sus accesores de vértices y su material. Raíz «MIDS», nodo «<NODO>_mid». Coste: +1,65 MB la flota completa y +0,64 MB la ligera; en la GPU no se duplica ningún vértice ni textura ni programa de shader. ILION y CALIBUR se quedan en ~31k (muchas piezas pequeñas), KIBEROS en ~19k.
- **Juego** (`ship.js`: `addMid`, `setMid`, `applyVis`; `main.js`: `updateLods`): la gemela de cada malla fundida usa el mismo búfer de vértices y otro índice. Completa a menos de `MID_R` (18 m; 12 en ligera, en distancia corregida por el zoom) y dentro del presupuesto ampliado; intermedia hasta `MID_D` (55 m; 32) y como mucho `MAX_DRAWN` naves (14; 9); más allá, malla ligera. La intermedia no proyecta sombra propia (la proyecta la malla ligera). El hangar descarta la intermedia. `?nomid` vuelve al sistema anterior.
- **Medido** con carreras grabadas (150 s, IA llevando al jugador; mismas posiciones evaluadas con cada política, solo naves delante de la cámara). Completa, ARCADIA / ÍO: mediana de triángulos de naves 142k → 86k / 97k → 32k, p95 320k → 220k / 279k → 250k, pico 495k → 373k / 625k → 488k; llamadas de dibujo p95 34 → 39 / 32 → 37; mallas ligeras a menos de 40 m: 5,4 % → 0 / 5,0 % → 0,1 %. Ligera, ARCADIA: p95 55k → 36k, pico 98k → 66k.
- **Capturas** a 18 y 30 m (completa frente a intermedia, ocho naves): sin diferencias apreciables.

## Naves a quemarropa sin malla ligera (27 de noviembre de 2026)
Dear veía rivales en malla ligera (proxy) muy cerca de la cámara. No era nuevo: venía del presupuesto de naves completas (solo las 7 más cercanas, 4 en ligera, 2 con el regulador al mínimo), que en pelotón dejaba la 8.ª como proxy a pocos metros. Medido en ARCADIA (120 s con la IA llevando al jugador, sin regulador): antes, rival proxy a menos de 30 m delante de la cámara en el 8–24 % de los fotogramas. Ahora (`updateLods`, `NEAR_FULL`/`NEAR_EXTRA`): toda rival a menos de 34 m (22 m en ligera, ×0,6 con el regulador al mínimo) y no detrás de la cámara va completa, con un tope de 7 por encima del presupuesto (4 en ligera). Resultado: 0 fotogramas con proxy cercano en completa y 1 de 3.420 en ligera; naves completas a la vez, media 6,2 y pico 11 en completa (pico 6 en ligera).

## AKO_23 · AKO RESEARCH, EOS_24 · EOS VESSELS y ADAX nuevo (27 de noviembre de 2026)
Tres modelos de Dear (Meshy), preparados fuera del repo y montados con `tools/addship.mjs` (morro −X → +Z, base en y = −0,2, logo de hangar como lámina PNG con alfa). LOD con `tools/lod.mjs`; flota ligera con `tools/lite.mjs` + `tools/addlite.mjs` (solo estas tres naves). 24 escuderías.
- **AKO_23 · AKO RESEARCH** (Ío, linaje exterior, pesada; modelo LONGBOW). 941k → 46,5k triángulos. Cabina biplaza en tándem de cristal negro sobre la huella de la cabina plana pintada, con tres bandas transversales y dos largueros. Librea blanca, amarillo azufre y grafito; logo AKO noventero en las góndolas y el lomo; matrícula AK-09. Cuatro toberas `AKO_Ion`; tira luminosa ámbar en cada ala y luces de navegación (roja a babor, verde a estribor). Escala 2,65 (índice de tamaño 1,13; a 3,0 daba 1,28).
- **EOS_24 · EOS VESSELS** (Fobos, linaje orbital, manejo; modelo DAWN FREIGHT): carguero rápido sin tripulación. 90k → 55k triángulos; los bajos colgantes de los ventiladores, aplastados contra el ala. Marfil cálido arriba, carbón de Fobos abajo, lomo de carga, bordes de ataque en degradado de amanecer y logo EOS (sol naciente) en la popa. Luces: aros de neón coral en los dos ventiladores (`EOS_Hover`) y solo dos puntos de propulsión en las bahías de popa (`EOS_Ion`).
- **ADAX_7** sustituido por el rediseño de Dear (amarillo y naranja, tres toberas): 144k → 55k triángulos. El nombre del costado izquierdo venía roto de Meshy («XUCD»): repintado. Mantiene sus valores de conducción y su logo de hangar.
- **Conducción (propuesta, a ajustar tras la prueba de Dear):** AKO V5 A3 M3, blindaje 5, masa 1,32, pierde poco contra el muro (0,85) y el turbo le dura más (`boostDrain` 0,75). EOS V4 A4 M5, blindaje 3, masa 0,85, mucho agarre (7,6), frágil contra el muro (1,2) y recarga antes el turbo (1,3).
- **Pendiente:** láminas de piloto (`pilots/ako_23.webp`, `pilots/eos_24.webp`; EOS no lleva piloto, se puede usar una imagen de la IA de carga).

## SAILETOR_22 · SAILETOR (noviembre 2026)

- **Origen:** modelo de Dear (`SAILATOR.glb`, 197k triángulos). Escudería de Plutón: materiales aerodinámicos, estabilidad y resistencia a condiciones extremas. Lámina del piloto en `pilots/sailetor_22.webp`.
- **Montaje** (`tools/sailetor.mjs`, mapa UV→posición en `tools/uvpos.mjs`): malla a 60k triángulos, escala 3,0. El naranja de la textura pasa a blanco perla (quedan negro y acentos naranja en las aletas delanteras y la popa); barniz. Tercio trasero ensanchado (z × 1,38 hacia popa, normales corregidas) y dos derivas en flecha (`WING=0` las quita).
- **Cúpula:** retícula hexagonal en geometría («SAILETOR | Canopy lattice»), proyectada por rayos solo sobre el cristal.
- **Suspensores:** filetes `SAILETOR_Hover` y halos «SAILETOR_Hover Halo» bajo las aletas delanteras y la popa; `ship.js` dibuja todo material «Halo» aditivo, sin sombra, y no lo cuenta en el tamaño del casco.
- **Librea de los hombros traseros** (materiales «SAILETOR_Name livery L/R»): calca en geometría proyectada desde arriba solo sobre el blanco —líneas de panel, remaches, galones naranja, dorsal 22—; la textura base se afila y los bordes blanco/negro se endurecen. La retícula se limita al cristal conectado a la cúpula (x ≤ 0,155).
- **Logo** (`tools/sailetor_logo.mjs`): anillo de órbita, vela-ala y corazón de Plutón.
- **Shaders:** `pow(x, 2.0)` con x negativo da NaN en algunas GPU (Neptuno en Tritón salía con medio disco azul plano); sustituido en todos los circuitos por `(x) * (x)`. No volver a usar `pow` con base que pueda ser negativa.

## VOSTOK_21 · VOSTOK PATROLS (noviembre 2026)
Nave 21, a partir del modelo de Dear (`GORDION.glb`, 10 000 triángulos, morro −X). Escudería de Tritón, linaje exterior, familia pesada; modelo SENTINEL.
- **Montaje** (`tools/vostok.mjs`, selección de cabina en `tools/sel.mjs`): escala 2,706 (≈4,7 m de largo), morro a +Z. Casco v2 «VOSTOK | Ancient armor»: acero claro gastado (base × 0,95 + 0,03, tinte frío), 520 haces de rayones y 1.700 desconchones procedurales que dejan ver metal desnudo (0,66/0,68/0,71); metal 0,12–0,4 en la pintura y hasta 1 en rayones y cantos, rugosidad 0,16–0,8. Doce luces de posición rojo-anaranjadas emisivas («VOSTOK | Running lamps red») en los extremos de las góndolas y la popa. Cabina «VOSTOK | Polished cockpit»: el canal alargado con el parabrisas y la ventana de la caja de popa (segunda cabina), sin mapa normal, rugosidad 0,42 y barniz.
- **Propulsión ventral:** sin motor trasero. Cuatro discos `VOSTOK_Ion` bajo el raíl de las góndolas; con `ventral: true` en `fleet.js`, `ship.js` orienta llama y halo abajo y atrás, acorta la llama y pone la luz del motor bajo la nave. Filetes `VOSTOK_Hover` a lo largo del raíl y brillo del motor tras las rejillas de popa (`VOSTOK_Grille_Hover`, lámina con lamas): toman el color de la escudería.
- **Nombre:** «VOSTOK» en letras de plantilla, pintura hueso gastada, proyectado sobre la pendiente de los carenados superiores (los dos costados).
- **Logo** (`tools/vostok_logo.mjs`): bastión hexagonal, ojo de vigilancia con pupila en rombo y flecha al este.
- **Escala de la flota** (`tools/size.mjs <glb>`): índice de tamaño visual (planta, popa, perfil y volumen frente a la mediana). Normalizar todas a 5,7 m de largo hacía enormes a las naves anchas; la regla es que ninguna pase de ≈1,13. VOSTOK 1,38 → 1,13 (× 0,82) y ORION_18 1,25 → 1,09 (`tools/rescale.mjs`, × 0,87: escala los hijos, mantiene la base en y = −0,2 y hornea el LOD; `LAYOUT=separate` para la flota ligera).
- **Flotas:** LOD regenerado con `tools/lod.mjs` (las demás naves quedan iguales); la flota ligera se amplía con `tools/addlite.mjs` (solo añade VOSTOK, sin rehacer las otras).
- **Lámina:** `pilots/vostok_21.webp` y `-s.webp`, a partir de «escuadron-vostok» de Dear (de su serie *Cortesía del tiempo*, imagen generada con IA): el Escuadrón Vostok en cabina sobre Tritón, con Neptuno.
## Auditoría de rendimiento móvil (11-11-2026, rama `claude/auditoria-rendimiento`)
- **Calidad en táctiles:** cualquier pantalla táctil arranca en ligera (`js/quality.js`). Antes, un táctil con 8 GB y 8 núcleos (casi cualquier Android de gama media) arrancaba en completa: 20 naves, sombras y cristal con transmisión, 2–4 millones de triángulos por fotograma. La completa sigue disponible a mano en Ajustes.
- **Mundo troceado** (`js/chunks.js`, tras `finishCircuit`): las mallas fusionadas de más de 9.000 triángulos se reparten en celdas que three.js descarta cuando no están en cuadro; también el terreno medio y lejano de Marte y los campos instanciados marcados con `userData.chunkInst`. Medido en ligera: de un 4 % a un 33 % menos de triángulos por fotograma según el circuito, a cambio de 10–70 draw calls más. `?nochunk` lo desactiva para comparar.
- **Detalle reducido:** si en ligera, ya con la resolución mínima, se sigue por debajo de ~38 fps, se quita la mitad de las instancias de decoración y las rivales pasan a su malla LOD a 26 m (en vez de 42). Se recuerda durante la sesión.
- **`?nolog`:** prueba sin búfer de profundidad logarítmico (solo para medir en el dispositivo; puede parpadear a lo lejos).
- **`?debug`:** ahora muestra también densidad de píxeles, calidad y sello de build (`<meta name="build">`, fecha UTC + commit).
- **Solar Map:** la ficha de cada circuito lleva el trazado real en hilo blanco, girando (`js/trackshape.js`, canvas 2D, sin WebGL). Datos en `js/trackshapes.data.js`, generados con `tools/trackshapes.py` (volver a ejecutarlo al retocar un trazado). La cinta va ensanchada ×3,2 y el relieve ×1,8 para que se lean; la planta es la real.
- **Naves en paleta** (`js/ship.js`, `mergeModel`): las piezas opacas de color liso de cada nave se funden en un solo material (dos si lleva desgaste), con color, metal, rugosidad y emisión en los vértices. Toberas, emisores, cristal y piezas con textura siguen aparte. Flota completa: de 307 a 95 draw calls; aspecto idéntico (renders comparados). `?nopal` lo desactiva.
- **ILION y CALIBUR** (flota ligera): de 32,5k a ~17k triángulos con `tools/slim_two.mjs` (suelda por posición, simplifica solo las piezas grandes y recalcula normales con ángulo de arista; cables y detalles intactos).
- **CALIBUR, núcleo estructural** (`tools/calibur_core.mjs`, en las dos flotas): la losa superior flotaba sobre un casco vacío y entre las placas doradas se veía el fondo. Columna de metal con cuadernas que sigue la cara inferior de la losa; usa el material de metal de la nave (sin draw calls nuevas).

## AKO 5,5 m con cabina de visor embutido · intro alta de OLYMPUS (2 dic. 2026)
- **AKO_23 rehecha en Blender** (`SARUS_FLOTA/SARUS_flota_v10_ako_suave.blend`, colección `AKO_V3`): casco original alargado a 5,50 m (morro 0,50, cuerpo 0,63, espina 0,35), cabina original sustituida por `AKO_cabin_shell`: una sola malla (esmalte, cristal, marco) con el visor como corte rehundido 22 mm bajo el carenado blanco y labio negro; sin capas superpuestas. Piloto a escala humana copiado de NEXUS. Contraste negro/blanco del panelado horneado en la textura (0,35).
- **Integración** (`tools/splice_ship.mjs`): exporta el subárbol desde Blender (renombrar el original a `_ORIG` durante la exportación), sustituye el nodo en las dos flotas y desecha la malla vieja. El casco salía facetado y sin soldar (120k vértices): suavizado por ángulo 30° y soldado en Blender → 54k vértices. Después `lod.mjs ONLY=AKO_23` y `mid.mjs` (completa y `TARGET=5000 LAYOUT=separate`). Flota completa 59,7 → 61,7 MB; ligera 22,1 → 24,3 MB.
- **Intro de OLYMPUS:** ya no sale del fondo de la caldera. Arranca a 14 km sobre el flanco, con la caldera entera y el horizonte en cuadro, y baja en espiral hasta asomar al borde de la pista (claves en `mars.js`). `introHigh` (circuits.js) aclara la niebla con la altura de la cámara durante la intro (`main.js`, se restaura al acabar).

## MIRANDA sin ranura junto a la salida · logo SENATOR · atmósfera en SELENE, ARCADIA, TIPHARES y NUEVA ITAKA (2 dic. 2026, noche)
- **MIRANDA, lateral derecho de la salida:** el acantilado (cinta de Verona Rupes) volaba ~150 m hacia fuera en los primeros 34 m de caída y se leía como una repisa suelta, con una ranura oscura entre ella y la meseta; además, el borde de la rejilla fina de 7 m dejaba escalones huecos (caras de pared invertidas, descartadas por el culling). Ahora la cresta de la cinta entra 16 m bajo la meseta (tapa los escalones), el vuelo crece a lo largo de ~400 m de caída y la roca se dibuja por las dos caras.
- **Logo SENATOR** (`tools/senator_logo.mjs`, nodo `LOGO_SAILETOR`): lemniscata vertical en cursiva; el trazo grueso blanco dibuja la S y dos hilos grafito completan el ∞; sello circular grafito. Sustituye al de la vela y el corazón de Plutón.
- **Atmósfera** (`circuits.js`): SELENE con una banda clara de polvo sobre el horizonte (lo lejano se funde en gris) y complejo minero lejano; ARCADIA con perspectiva aérea más densa y megaestructuras en la bruma; TIPHARES con bruma ácida en capas y agujas que salen del mar de nubes; NUEVA ITAKA con resplandor azul de la Tierra en la distancia y muelles orbitales flotantes.
- **`skyline.js`:** nuevas opciones `drop` (la torre se hunde bajo el suelo), `lift` (altura variable), `free` (sin suelo), `rough`, `metal`; también funciona en los circuitos de archivo (SELENE, ARCADIA).

## Edificios con salas y SELENE como base minera (17 dic. 2026)
- **Interruptor:** `CIUDAD2` (`js/salas.js`). Activo por defecto en calidad completa; `?ciudad1` enseña el aspecto anterior para comparar. La versión ligera (móviles) no cambia.
- **Salas tras el vidrio** (`js/salas.js`, interior mapping, sin geometría añadida): HELIOPOLIS (`helix.js`, con torres cilíndricas de trama fina), THARSIS, EUROPA y ARCADIA (`facades.js`, `landscape.js`), PHOBOS (`skyline.js`) y ENCELADUS (casco propio). Luces en ámbar, champán, blanco frío y algún azul, con zonas apagadas. En piezas de revolución la trama va por `uv.y` en metros.
- **CERES y CASSINI:** nivel de detalle de cada roca según el tamaño máximo con que se ve desde la pista; unos 170–470 mil triángulos menos por fotograma.
- **SELENE** (`js/luna.js`, sustituye a las agujas de `selene.js` en calidad completa): relieve procedural con circo de acantilados, cantera en terrazas, hilera de silos, avenida de depósitos hacia la plataforma del cohete, línea de paneles solares, tubos presurizados, perforadoras, maquinaria y una nave-taller abierta en el sitio exacto del túnel. El trazado, el túnel (1850 m, 300 m) y los pórticos (4025, 3425 y 5325 m) son los de antes. Sombra del sol, sombra del tablero y charcos de luz en una textura calculada al construir (`bakeLight`).
- **Cohetes:** cada circuito usa sus propias plataformas (antes se quedaban las del primero que se cargaba).
- **Sin medir:** rendimiento en tarjeta gráfica real. Pendiente: maquinaria más detallada y más presencia de la cantera desde la pista.
- **Copia previa:** `estable/2026-12-17-antes-de-ciudad2`.

## SELENE · maquinaria y blindaje (17 dic. 2026, rama `claude/selene-maquinaria`)
- **`js/luna_piezas.js`:** piel de blindaje pintada en lienzo (placas, juntas, escotillas, rejillas, tornillos, rótulos propios; color y relieve, con mipmaps), tubos articulados por curva (`tubo`: placas con canto, juntas dentadas, abrazaderas con franjas, faldón), cuerpos facetados (`loft`, `beam`) y máquinas: caminante de cuatro patas, grúa de disco, rotopala (la rueda gira), estación «caracol» del acantilado (el rotor gira), cinta de la cantera, volquetes y excavadoras nuevos, y la ciudadela anular del horizonte.
- **Dónde:** tubo del maglev en la salida, conductos de la nave-taller y de la pared norte, caracol frente a la pista en f 0,11–0,17, ciudadela bajo la Tierra en f 0,8–0,87.
- **Siguiente (Dear):** referencias para llevar el detalle fino a interiores (CALORIS y otras fases con túneles) y megaestructuras sobre suelo rojo.

## CALORIS grabado · moles de OLYMPUS · hielo en llamas en TRITÓN (17 dic. 2026, rama `claude/selene-maquinaria`)
- **`js/grabado.js`:** relieve industrial menudo en un lienzo (altura, tono, brasas) con paralaje, normal y «luz de fuga» (brillo rasante que crece con la distancia). `GRAB_GLSL` para shaders propios y `conGrabado(material, opciones)` para añadirlo a cualquier material estándar. En CALORIS: muros, techos, fondo, THE WELL y las dos horquillas; rieles corridos en las naves anchas. Verde agua en los tramos de servicio y ámbar en los de fundición. La luz solo actúa dentro de la misma galería (`uNave`).
- **`js/mole.js`:** megaestructura con rampa, capilla bajo visera y cuerpo en sombra. Dos en OLYMPUS: al este con el sol de cara (recta de salida) y al oeste a contraluz.
- **`js/humo.js`:** columnas de humo negro tumbadas por el viento, fuego, brasas y restos. En TRITÓN sustituyen a los géiseres; el suelo pasa a banquisa con canales, hollín y resplandor. Cielo plomizo por debajo de `capa` (2600 m); por encima se ve el espacio, así que la intro desde órbita no cambia.
- Todo detrás de `CIUDAD2` (`?ciudad1` = aspecto anterior; la versión ligera no cambia).

## OLYMPUS: el Monte Olimpo y el terreno habitado (17 dic. 2026)
- **`js/olimpo.js`:** domo de 13 km de ancho al oeste, con escarpe en los hombros, caserío, luces e hileras, y el sol rompiendo por la cresta en la recta larga. Su faldón se apoya en el terreno y cae como pared hacia la caldera. Color rojo cerca del sol y casi negro abajo.
- **Cielo:** `sky.core` (atmosphere.js) pinta el núcleo azul del sol marciano. Sol a 0,215 (antes 0,15); `skyline.claro` despeja de torres la calle hacia el sol.
- **Terreno:** plataformas circulares con anillos rotos y máquina central, costillares en ruinas, grupos de torres con pasarelas, peñascos y luces sueltas; el suelo lleva surcos concéntricos, rodadas, costras y rizos de viento. La mole con rampa queda solo al este.

## OLYMPUS · la bajada a la caldera (17 dic. 2026)
- `js/olimpo_caldera.js` (`buildBajada`, llamado desde `buildOlimpo`): sustituye la lámina lisa con que el faldón del domo caía al cráter. Once niveles de terrazas en bloques, contrafuertes con arista de luz, puentes, cornisas/rampas/ascensores en los costados y, en el fondo, zócalos, plataformas circulares, manzanas y calzadas. Una sola malla, ~64k triángulos, sin sombras, solo en calidad completa.
- El shader del domo descarta el faldón (`vI.x > 0.8242`) dentro del círculo de la caldera. Por encima del borde el domo no cambia.
- Regla: nada de la ciudad sube por encima del borde, para que desde la pista la silueta del domo quede limpia. Con la cámara baja (`pista` en el shader) la ciudad se vela con bruma y baja de luz.

## TRITÓN y PLUTÓN · relieve menudo bajo tierra (17 dic. 2026)
- Mismo grabado que CALORIS (`grabado.js`), solo en calidad completa. `conGrabado` admite ahora `brasa` (color de las luces menudas).
- **TRITÓN:** la sima alterna paños forrados y hielo vivo (`obra()` en el shader de estratos); las galerías van casi enteras forradas. Las bandas de luz de la sima pasan a dos líneas finas con cortes. Bruma del fondo: `heightDensity` de 0,00006 a 0,000021. Pilares y fachadas con material propio (`muro`).
- **PLUTÓN:** las minas siguen a oscuras; cada fila de lámparas baña el muro que tiene al lado (`sBano`) y descubre el relieve.
- Los muros llevan un atributo `aG` (altura o ancho desde el tablero, nave grande o galería, y en PLUTÓN metros por labio).
- **Llamas (todas las naves):** al quedar fuera del casco deslumbraban; brillos y largos recalibrados en `buildExhaust`/`updateEngine`. AKO lleva las llamas al 40 % para que se lea la vela.

## MIRANDA · la Corona de Verona (18 dic. 2026)
- `js/miranda_base.js` (`buildCorona`, desde `buildMiranda`, solo calidad completa): un único hábitat asomado al borde de Verona Rupes, ~2,3 km al este de la recta. Inspirado en el domo de OLYMPUS pero de otra familia: 24 nervios-hoja alrededor de una cúpula baja de paneles de hielo, óculo y aguja; casco en peonza bajo la mitad que vuela; ciudad colgada en la pared con espina central y dos ascensores hasta el fondo (−4200); zócalo de anillos y calzada de luz hasta la pista.
- `miranda.js` expone `cara(x, z, y)`: punto de la pared del acantilado a una cota (misma deformación que la malla).
- Una malla, +17k triángulos dibujados; trazado y hash sin cambios; versión ligera intacta.

## CASSINI · astillero, hielo y salsa de carrera (18 dic. 2026)
- **Juego (todas las calidades):** dos anillos de restauración (m 1010 y 3990), dos filas de tres turbos azules (`track.megaRows`, m 1500 y 4520) y dos filas de cohetes de doble impacto (`track.heavyRows`, m 690 y 3270: púrpura a los lados, verde en medio; reaparecen a los 20 s). `pickups.js` admite ahora `track.heavyRows`.
- **Vista (solo calidad completa):** `js/cassini_astillero.js` sustituye a las agujas genéricas del horizonte (skyline nulo con ?ciudad2): un dique anular de 1,4 km con un casco a medio forrar, grúas y chispas de soldadura, y dos estaciones-huso con discos y naves amarradas. Rocas de hielo (borde azulado, destellos, polvo); grado de color menos sepia.
- Trazado y hash sin cambios; nada invade la pista; +4 % de triángulos en las vistas con astillero.

## PHOBOS · túneles con relieve y focos en la cara de noche (18 dic. 2026)
- Solo calidad completa. Túneles octogonales con el grabado (`conGrabado`, fuera de las tiras) y las tiras de luz bañan la chapa de al lado y descubren el relieve.
- Mástiles de focos cada ~300 m en la pista al aire (hasta 22), con charcos de luz cálida en el regolito (`rock.userData.luces` → `uLuz` en `rockMaterial`).

## ENCÉLADO · tubos con relieve de nave limpia (18 dic. 2026)
- Solo calidad completa. `tubeMaterial` lleva el grabado por dentro (claro y fino: tono 0,66–1,22), fuera de las tiras de luz y de las bandas de peligro.

## NUEVA ITAKA · la isla habitada por debajo (18 dic. 2026)
- Solo calidad completa. `js/itaka_puerto.js`: terrazas anulares abrazadas al cono de roca, aguja invertida con discos y baliza, tres muelles con naves, cascadas que caen del borde y se deshacen en niebla, collar de luces en el canto. Sustituye a las agujas genéricas (skyline nulo con ?ciudad2).
- Cúpula: el hexágono se queda (Dear); en el cénit y en la franja junto al borde, celosía rectilínea fina, con un aro de costura entre tramas. Tubo y túneles enterrados sin cambios.
- Pulido (18 dic.): terrazas de abajo con franjas de ventanas por planta, montantes y bloques colgados; cascadas que se curvan y se abren en hebras (y dos finas más). Superficie: faro de la sede (190 m, corona cian, pabellón anular) junto a la salida y paseo del borde con barandilla, bordillo cian, farolas y nueve miradores. Trazado idéntico, sin invasión, ligera sin cambios, +8 % triángulos.

## PARRILLA según la carrera anterior (18 dic. 2026)
- Dear: «siempre están en la pole las mismas naves». Los rivales salen en el orden en que acabaron la carrera anterior (sin carrera previa, sorteo). El jugador mantiene su casilla (8º).
- La pericia de las IA ya no depende de la casilla: el mismo abanico de valores (misma dificultad) se reparte al azar cada carrera, para que la pole no garantice repetir victoria. Gancho de prueba `__srs.resetRace()`.

## ARCADIA · Tierra futura, primer paso (18 dic. 2026)
- Solo ?ciudad2. `js/arcadia_verde.js`: el lomo de los cinco monolitos (losas lisas con rótulo y sus piezas) se sustituye por torres jardín de tres hojas escalonadas sobre la misma huella: muro cortina claro (curtainWall), jardines en altura cada ~140 m con losa volada, canto de luz, árboles y verde colgante, cubiertas plantadas, mástil en la hoja central y podio verde. La rampa curva de lanzamiento se queda (los cohetes salen igual).
- Fachadas de la ciudad (facadeMaterial, ciudad2): cubiertas con jardín (56 %), placas solares (30 %) o terraza clara.
- Trazado idéntico, sin invasión, ligera sin cambios, +9 % triángulos.
- Paso 2 y 3 (18 dic.): las torres jardín crecen DETRÁS del lomo (huella del lomo + 170 m hacia atrás); la rampa curva de lanzamiento y su número (01…05) se quedan delante, ahora marfil con anillos de luz cian cada 32 m (pylonMaterial). Pilones de la pista: el mismo material (antes, postes herrumbre). Módulos de servicio de los sectores claros (antes, cajas de madera); bloques de servicio sin marrón. Lejos: megaestructuras más claras con balizas blancas fijas, aire algo más limpio y horizonte menos ocre. Trazado idéntico, sin invasión, ligera sin cambios, +8 % triángulos.

## Nave insignia, luces de promoción y bosque de NUEVA ITAKA (27 dic. 2026)
- **Nave insignia** (`js/insignia.js`, tabla `SITIOS`): siete estaciones. En NUEVA ITAKA, a la izquierda del haz de la pista; en CERES, en el hueco de cielo; `relleno` = luz reflejada en el costado (CERES, HELIÓPOLIS). Para buscar encuadres: `__srs.insignia.probar({ lat, h })`. `?noinsignia` la quita.
- **Luces de promoción** (`js/insignia_luces.js`, textos en `js/promo_textos.js`; solo calidad completa, `?nopromo` las quita): mástiles con puntos de luz en onda, cuatro focos azules volumétricos y dos vallas en V con carteles propios de la SARUS y sus escuderías (referencia de Dear: dirigible publicitario de cine; idea, no copia).
- **Bosque** (`js/bosque.js`, solo calidad completa; la ligera conserva los árboles anteriores): a menos de 95 m de la pista, árboles con tronco y ramas; más lejos, la foto de esos mismos árboles en planos cruzados (se hace al cargar). Masas y claros con `densidad()`, sotobosque, rocas, hierba y flores en la franja de la carrera, mantillo en el suelo, brisa en la GPU.
- El follaje **no voltea la normal** en la cara trasera: era la causa de las caras blancas y negras.
- **Alcance por celdas** (`update` de `bosque.js`): las celdas lejanas cambian los árboles por su foto y apagan hierba y arbustos.
- Medido en 10 puntos de la vuelta: media 986.000 → 1.270.000 triángulos y 134 → 178 órdenes de dibujo. Los siete trazados con nave, idénticos; ninguna planta a menos de 20 m del eje. Falta medir en un equipo con tarjeta gráfica.
- Reutilizable en ARCADIA: `bosque.js` entero (torres jardín y vegetación baja).

## Cabecera «Ignición» (27 dic. 2026)
- `js/cabecera.js`, solo calidad completa. La carga es la apertura: **reactor** (el Sol con placas hexagonales que se abren con el progreso real y responden al ratón) → **viaje** (retroceso hasta ver el sistema, caída hacia la Tierra) → **nave insignia** (el rótulo del casco cae sobre las letras del título, constante `ROT`) → **escena viva** (Tierra, anillo, circuito con reflejo, VEGA) con paralaje y el menú de siempre. Unos 15 s; tiempos en `T`.
- Título: `cover-sarus.webp`, sacado de la portada con `tools/cover/titulo.py`. La ilustración (`cover-title*.webp`) queda para la versión ligera y como reserva si la escena falla.
- Primer gesto = sonido (la voz espera al título); segundo gesto = saltar. Entera una vez por sesión. `?intro` la repite, `?portada` = cabecera anterior. Con «reducir movimiento» va directa a la escena final.
- Usa el renderer del juego (un solo contexto WebGL) y suelta sus búferes al salir del menú (`dormir()`).
- Arreglado en `insignia_luces.js`: píxeles inválidos en el borde de los focos (puntos negros).
- Referencia de Dear: richardmattka.com (núcleo vivo, casi negro); idea y ritmo, no diseño.
- Antes de arrancar, `preparar()` compila y sube a la gráfica toda la escena mientras el reactor late (evita tirones en la primera carga). Resolución propia (la de carrera puede estar rebajada) con su regulador (`regula()`); al salir se devuelve la del juego.
- El limbo de la Tierra queda por debajo del título: UNION SERIES siempre sobre espacio oscuro.

## CALORIS con paredes en las horquillas · ARCADIA, viaducto jardín (27 dic. 2026)
- **CALORIS:** los tubos de las dos horquillas (s≈1070 y s≈5450) no se dibujaban en calidad completa desde el 17 dic.: recibían dos veces el relieve de `grabado.js` y el sombreador no compilaba. `tubeMaterial` tiene ahora `relieve: false` para quien pone el suyo.
- **Prueba nueva** `tools/pruebas/sombreadores.py`: enlaza todos los programas de cada fase; 17/17 sin fallos. Pasarla antes de publicar.
- **ARCADIA** (`buildCosta`, `jardineras` en `js/bosque.js`; solo calidad completa): la pista va a cientos de metros del suelo y la vegetación a ras de tierra casi no se veía, así que el verde sube al viaducto: 135 jardineras marfil por fuera del muro con canto de luz cian, flor y arbusto, cipreses solo en rectas (en curva taparían la vista) y verde colgante que se ve desde los niveles inferiores. Fuera del túnel, la salida y los cruces de niveles. En tierra y en las torres jardín, cipreses, pinos piñoneros y olivos en lugar de conos y bolas.
- Medido en 10 puntos: 547.000 → 558.000 triángulos y 135 → 204 órdenes de dibujo. Trazados idénticos en las 17 fases; planta más próxima al eje, 19,7 m (muro a 16,8 m).
