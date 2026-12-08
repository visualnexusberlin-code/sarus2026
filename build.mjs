// Genera dist/index.html: página única y autónoma (three.js + juego + modelo gzip/base64 incrustados).
import { build } from 'esbuild';
import fs from 'fs';
import zlib from 'zlib';
const r = await build({ entryPoints: ['js/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none', alias: { postprocessing: './js/stub-postprocessing.js' } });
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const pack = (f) => zlib.gzipSync(fs.readFileSync(f), { level: 9 }).toString('base64').replace(/.{1,4096}/g, '$&\n');
const b64 = pack('saturn6.glb'), b64f = pack('ships45.glb');
let html = fs.readFileSync('index.html', 'utf8');
// sello de build (fecha + commit): para saber qué versión está viendo quien prueba. Visible en ?debug y en <meta name="build">.
let rev = 'local'; try { rev = (await import('child_process')).execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { /* sin git */ }
const stamp = `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${rev}`;
html = html.replace('<title>', `<meta name="build" content="${stamp}">\n<title>`);
const start = html.indexOf('<script type="importmap">');
const end = html.indexOf('<script type="module" src="js/main.js"></script>') + '<script type="module" src="js/main.js"></script>'.length;
const head = html.slice(0, start), tail = html.slice(end);
// TARGET=android (npm run build:android): solo la versión web, en www/, para empaquetarla con Capacitor (sin single.html).
const ANDROID = process.env.TARGET === 'android';
const OUT = ANDROID ? 'www' : 'dist';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
// 1) Web (Firebase): página ligera; modelos y música como archivos aparte (sin límite de tamaño, caché del navegador)
const web = head + `<script>\n${js}\n</script>` + tail;
fs.writeFileSync(OUT + '/index.html', web);
for (const f of ['saturn6.glb', 'ships45.glb', 'ships45_lite.glb', 'music-obsidian-perimeter.mp3', 'music-obsidian-pursuit.mp3', 'music-black-glass-horizon.mp3', 'music-glass-observatory.mp3', 'music-theorbo-in-motion.mp3', 'music-velvet-velocity.mp3', 'music-beneath-the-ninth.mp3', 'music-glacial-pursuit.mp3', 'vo-title.mp3', 'sarus-mark.svg', 'miranda.jpg', 'cover-title.webp', 'cover-title-sm.webp']) fs.copyFileSync(f, OUT + '/' + f);
fs.cpSync('pilots', OUT + '/pilots', { recursive: true });
fs.cpSync('fonts', OUT + '/fonts', { recursive: true });
fs.cpSync('sfx', OUT + '/sfx', { recursive: true });         // efectos de sonido (muestras de Dear procesadas, ~440 KB)     // tipografías en local (sin Google Fonts)   // láminas de pilotos del hangar (WebP, se cargan bajo demanda)
fs.copyFileSync('privacidad.html', OUT + '/privacidad.html');   // política de privacidad (enlace obligatorio en Google Play)
if (ANDROID) { console.log('android', (web.length / 1e6).toFixed(2), 'MB + modelos en www/'); process.exit(0); }
// 2) Visor de Claude: todo incrustado en un solo archivo (límite 16 MB)
const single = head + `<script id="model-data" type="text/plain">\n${b64}</script>\n<script id="model-fleet" type="text/plain">\n${b64f}</script>\n<script id="music-data" type="text/plain">${fs.readFileSync('music-obsidian-perimeter.mp3').toString('base64')}</script>\n<script id="voice-data" type="text/plain">${fs.readFileSync('vo-title.mp3').toString('base64')}</script>\n<script>\n${js}\n</script>` + tail;
fs.writeFileSync('dist/single.html', single);
console.log('web', (web.length / 1e6).toFixed(2), 'MB + modelos · single', (single.length / 1e6).toFixed(2), 'MB · js', (js.length / 1e3).toFixed(0), 'KB');
