# Nave insignia SARUS

`insignia.glb` (escritorio, 48.600 triángulos) e `insignia_lite.glb` (móvil, 12.100) salen del modelo de Dear hecho con Meshy.
Se carga en `js/insignia.js`; la tabla `SITIOS` de ese archivo dice dónde se fondea en cada estación. `?noinsignia` la quita para comparar.

Pasos, en una carpeta de trabajo aparte (rutas relativas a ella):
1. `1_malla.py <original.glb>` saca la malla a `mesh.npz`. Las tres texturas incrustadas van a `glb/tex0.jpeg` (color), `tex1.png` (metal y rugosidad) y `tex2.png` (relieve).
2. `2_texeles.py` calcula la posición y la normal de cada texel.
3. `3_librea.py` borra el rótulo y el emblema de origen y pinta SARUS, el rayo, las ventanas y las toberas. Necesita `bolt.png` (`sarus-mark.svg` a 900 px) y `ortho1.jpg` (alzado de estribor del original, 1800 × 800, x de −1 a 1).
4. `4_glb.mjs salida.glb 0.4 0.002 2048 2048 84` (escritorio) y `salida_lite.glb 0.1 0.01 1024 0 78` (móvil): simplifica y empaqueta en WebP. Lee el original en `../www/orig.glb`.
