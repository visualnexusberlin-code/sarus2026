// SAILETOR_22 → SENATOR (dic. 2026): librea sobria sobre la nave ya montada en la flota (no necesita el modelo original).
//  1. Casco: los acentos naranja pasan a negro satinado; zonas aleatorias de blanco y negro mate con bordes duros
//     (celdas 3D alargadas a lo largo, así el corte es nítido también en flancos curvos); líneas discontinuas
//     longitudinales y transversales que invierten el color de debajo. Todo se pinta por posición (mapa UV→posición).
//  2. Hombros traseros (calca en geometría «SAILETOR_Name livery L/R»): nueva lámina sobria, solo grafito.
//  3. Placa de la flota: se repinta solo el recuadro de esta nave en el atlas común con el nombre nuevo.
// Uso: F=ships45.glb LITEF=ships45_lite.glb OUT=dir [SEED=7] [PREVIEW=dir] node tools/senator.mjs
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import fs from 'node:fs';
import { uvPosMap } from './uvpos.mjs';
import { fleetData } from './livery/fleetdata.mjs';
import { plateSVG, TILE_W, TILE_H } from './livery/plates.mjs';

const REPO = process.env.REPO || '/home/claude/sarus2026', NODE = 'SAILETOR_22', OUT = process.env.OUT, PRE = process.env.PREVIEW;
const SEED = +(process.env.SEED || 7), TW = 2048;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const ioLite = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE);

// ── hash determinista
const hash = (...v) => { let h = 2166136261 ^ SEED; for (const n of v) { h = Math.imul(h ^ (n | 0), 16777619); h ^= h >>> 13; } h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const findHullPrim = (doc) => {
  const V = doc.getRoot().listScenes()[0].listChildren().find((n) => n.getName() === NODE);
  const H = V.listChildren().find((n) => n.getName() === NODE + '_hull');
  let prim = null; H.traverse((n) => { if (!prim && n.getMesh()) prim = n.getMesh().listPrimitives()[0]; });
  return { V, prim };
};

// ── 1. casco (se calcula una vez, en la flota completa)
async function paintHull(prim) {
  const mat = prim.getMaterial();
  const { map: PM, ok: POK } = uvPosMap(prim, TW);
  const bc0 = await sharp(Buffer.from(mat.getBaseColorTexture().getImage())).removeAlpha().resize(TW, TW).raw().toBuffer();
  const mr0 = await sharp(Buffer.from(mat.getMetallicRoughnessTexture().getImage())).removeAlpha().resize(TW, TW).raw().toBuffer();
  const bc = Buffer.from(bc0), mr = Buffer.from(mr0);
  const WHITE = [0.86, 0.865, 0.87], BLACK = [0.022, 0.023, 0.026];
  // zonas aleatorias: celdas alargadas (x a lo largo, morro −X), filas desplazadas; no tocan la cúpula ni los hombros
  const SX = +(process.env.SX || 0.26), SY = 0.11, SZ = 0.11, PB = +(process.env.PB || 0.45), CHROME = +(process.env.CHROME ?? 0.4), ROUGH = +(process.env.ROUGH || 150);
  const zone = (x, y, z) => {
    if (x > 0.0 && x < 0.74 && Math.abs(z) > 0.09 && Math.abs(z) < 0.42 && y > -0.02) return 0;   // hombros: los pinta la calca
    const iy = Math.floor(y / SY), iz = Math.floor(z / SZ), ix = Math.floor((x + hash(iy, iz, 1) * SX) / SX);
    const r = hash(ix, iy, iz);
    return r < PB ? -1 : 0;   // −1: el panel blanco pasa a negro mate
  };
  // líneas discontinuas: longitudinales (|z| fijo, trazos a lo largo de x) y transversales (x fijo, trazos a lo ancho)
  const LZ = [0.135, 0.3], LX = [-0.3, 0.38], W = 0.005, DASH = 0.05, ON = 0.58;
  const dashed = (x, y, z) => {
    for (const z0 of LZ) { const d = Math.abs(Math.abs(z) - z0); if (d < W && ((x / DASH) % 1 + 1) % 1 < ON) return true; }
    for (const x0 of LX) { const d = Math.abs(x - x0); if (d < W && ((Math.abs(z) / DASH) % 1) < ON && y > -0.05) return true; }
    return false;
  };
  let nz = 0, nd = 0, no = 0;
  for (let k = 0; k < TW * TW; k++) {
    if (!POK[k]) continue;
    const x = PM[k * 3], y = PM[k * 3 + 1], z = PM[k * 3 + 2];
    if (y > 0.12 && x < 0.2 && Math.abs(z) < 0.16) continue;   // cúpula y su cristal
    const r = bc0[k * 3], g = bc0[k * 3 + 1], b = bc0[k * 3 + 2], lum = (r + g + b) / 765;
    const det = 0.88 + 0.24 * Math.min(1, lum * 1.4);   // conserva algo del relieve pintado
    let col = null, metal = null, rough = null;
    if (r > g * 1.35 && r > 90) { col = BLACK; metal = 0.15; rough = 0.42; no++; }   // acentos naranja → negro satinado
    // solo los paneles blancos (composite liso) entran en el juego blanco/negro: el cromo y la mecánica quedan como están
    const white = lum > 0.55 && Math.max(r, g, b) - Math.min(r, g, b) < 60;
    const zn = white ? zone(x, y, z) : 0;
    if (zn) { col = BLACK; metal = 0; rough = 0.55; nz++; }
    if ((white || col) && dashed(x, y, z)) { col = col ? WHITE : BLACK; metal = 0; rough = 0.45; nd++; }
    if (!col) {   // cromo y mecánica oscura → grafito satinado (menos espejo, más sobrio)
      if (!white && lum < 0.4) { mr[k * 3 + 2] = Math.round(mr0[k * 3 + 2] * CHROME); mr[k * 3 + 1] = Math.max(mr0[k * 3 + 1], ROUGH); }
      continue;
    }
    for (let c = 0; c < 3; c++) bc[k * 3 + c] = Math.min(255, Math.round(col[c] * 255 * (col === WHITE ? Math.min(1, det) : det)));
    mr[k * 3 + 1] = Math.round(rough * 255); mr[k * 3 + 2] = Math.round(metal * 255);
  }
  console.log('texeles: zonas', nz, 'líneas', nd, 'naranja→negro', no);
  return { bc: await sharp(bc, { raw: { width: TW, height: TW, channels: 3 } }), mr: await sharp(mr, { raw: { width: TW, height: TW, channels: 3 } }) };
}

// ── 2. lámina de los hombros (560×1250, morro arriba; x 0–180 hombro interior, 360–520 flanco)
function shoulderSVG(mir) {
  const W = 560, H = 1250, G = '#111317';
  const R = (a, b) => hash(a, b, 99);
  const two = (x, y, w, h, sw) => `<polyline fill="none" stroke="${G}" stroke-width="${sw}" stroke-linejoin="miter" points="${x},${y} ${x + w},${y} ${x + w},${y + h / 2} ${x},${y + h / 2} ${x},${y + h} ${x + w},${y + h}"/>`;
  const dash = (x1, y1, x2, y2, w, d, g) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${G}" stroke-width="${w}" stroke-dasharray="${d} ${g}" fill="none"/>`;
  let blocks = '';
  // bloques negros escalonados, al azar pero repartidos: hombro interior y flanco
  for (let i = 0; i < 7; i++) { const y = 170 + i * 150 + R(i, 1) * 60, h = 30 + R(i, 2) * 90; if (R(i, 3) < 0.55) blocks += `<rect x="${R(i, 4) < 0.5 ? 0 : 60}" y="${y.toFixed(0)}" width="${(60 + R(i, 5) * 120).toFixed(0)}" height="${h.toFixed(0)}"/>`; }
  for (let i = 0; i < 5; i++) { const y = 200 + i * 200 + R(i, 6) * 80, h = 40 + R(i, 7) * 120; if (R(i, 8) < 0.6) blocks += `<rect x="${(380 + R(i, 9) * 60).toFixed(0)}" y="${y.toFixed(0)}" width="${(40 + R(i, 10) * 80).toFixed(0)}" height="${h.toFixed(0)}"/>`; }
  const body = `
    <g fill="${G}">${blocks}</g>
    ${dash(30, 150, 30, 1230, 5, 34, 18)}${dash(150, 150, 150, 1230, 5, 34, 18)}
    ${dash(0, 330, 180, 330, 4, 16, 10)}${dash(0, 880, 180, 880, 4, 16, 10)}
    <path d="M402,150 V1200" stroke="${G}" stroke-width="4" fill="none"/>${dash(486, 150, 486, 1200, 5, 26, 16)}
    ${dash(370, 640, 520, 640, 4, 16, 10)}
    <g fill="${G}">${[...Array(9).keys()].map((i) => `<rect x="${70 + i * 9}" y="${1120}" width="4" height="${18 + (i % 3) * 10}"/>`).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g${mir ? ` transform="translate(${W},0) scale(-1,1)"` : ''}>${body}</g>${two(mir ? 484 : 64, 715, 24, 62, 9)}${two(mir ? 448 : 100, 715, 24, 62, 9)}</svg>`;
}

// ── 3. recuadro del atlas de placas
async function newPlate() {
  const d = fleetData(REPO).find((f) => f.node === NODE);
  console.log('placa:', d.name, '·', d.house);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}">${plateSVG(d)}</svg>`)).png().toBuffer();
}
async function patchAtlas(V) {
  const n = V.listChildren().find((c) => c.getName() === NODE + '_name'), p = n.getMesh().listPrimitives()[0];
  const tex = p.getMaterial().getBaseColorTexture(), [AW, AH] = tex.getSize(), U = p.getAttribute('TEXCOORD_0');
  let u0 = 1, u1 = 0, v0 = 1, v1 = 0; const t = [0, 0];
  for (let i = 0; i < U.getCount(); i++) { U.getElement(i, t); u0 = Math.min(u0, t[0]); u1 = Math.max(u1, t[0]); v0 = Math.min(v0, t[1]); v1 = Math.max(v1, t[1]); }
  const sc = AW / 2048, tw = TILE_W * sc, th = TILE_H * sc;   // atlas de 2 columnas (ligera: mitad)
  const col = Math.floor(((u0 + u1) / 2) * AW / tw), row = Math.floor(((v0 + v1) / 2) * AH / th);
  const left = Math.round(col * tw), top = Math.round(row * th);
  const tile = await sharp(await newPlate()).resize(Math.round(tw), Math.round(th)).png().toBuffer();
  const cleared = await sharp(Buffer.from(tex.getImage())).ensureAlpha().composite([{ input: { create: { width: Math.round(tw), height: Math.round(th), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }, left, top, blend: 'clear' }]).png().toBuffer();
  const out = await sharp(cleared).composite([{ input: tile, left, top }]).png({ compressionLevel: 9 }).toBuffer();
  tex.setImage(new Uint8Array(out));
  console.log('atlas', AW, 'x', AH, 'recuadro', col, row);
  return out;
}

async function apply(doc, hull, lite) {
  const { V, prim } = findHullPrim(doc), mat = prim.getMaterial(), S = lite ? 512 : TW;
  mat.getBaseColorTexture().setImage(new Uint8Array(await hull.bc.clone().resize(S, S).sharpen(lite ? undefined : { sigma: 0.8 }).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer())).setMimeType('image/jpeg');
  mat.getMetallicRoughnessTexture().setImage(new Uint8Array(await hull.mr.clone().resize(S, S).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer())).setMimeType('image/jpeg');
  mat.setName('SAILETOR | Senator composite');
  mat.getExtension('KHR_materials_clearcoat')?.setClearcoatFactor(+(process.env.CC || 0.3)).setClearcoatRoughnessFactor(0.3);   // barniz más discreto
  for (const side of ['L', 'R']) {
    const n = V.listChildren().find((c) => c.getName() === `${NODE}_livery${side}`), lm = n.getMesh().listPrimitives()[0].getMaterial();
    let png = await sharp(Buffer.from(shoulderSVG(side === 'L'))).ensureAlpha().png().toBuffer();
    if (lite) png = await sharp(png).resize(229, 512).png().toBuffer();
    lm.getBaseColorTexture().setImage(new Uint8Array(png));
    if (PRE && !lite && side === 'R') await sharp(png).flatten({ background: '#dfe3e8' }).toFile(`${PRE}/hombro.png`);
  }
  const atl = await patchAtlas(V);
  if (PRE && !lite) fs.writeFileSync(`${PRE}/atlas.png`, atl);
}

const full = await io.read(process.env.F);
const hull = await paintHull(findHullPrim(full).prim);
if (PRE) await hull.bc.clone().resize(1024).jpeg().toFile(`${PRE}/casco_tex.jpg`);
await apply(full, hull, false);
await io.write(`${OUT}/ships45.glb`, full);
if (process.env.LITEF) { const lite = await ioLite.read(process.env.LITEF); await apply(lite, hull, true); await ioLite.write(`${OUT}/ships45_lite.glb`, lite); }
console.log('ok');
