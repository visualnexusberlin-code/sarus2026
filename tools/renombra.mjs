// Cambia el nombre de una nave en la flota ya montada (dic. 2026): repinta solo su recuadro en el atlas común de placas
// («FLEET | Name livery») con el nombre de js/fleet.js y, si se pide, quita las primitivas con el nombre viejo modelado.
// Uso: NODE=UBIK_15 [DROP='UBIK | Silver stencils'] F=ships45.glb LITEF=ships45_lite.glb OUT=dir node tools/renombra.mjs
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { fleetData } from './livery/fleetdata.mjs';
import { plateSVG, TILE_W, TILE_H } from './livery/plates.mjs';

const REPO = process.env.REPO || '/home/claude/sarus2026', NODE = process.env.NODE, OUT = process.env.OUT;
const DROP = (process.env.DROP || '').split(';').filter(Boolean);
const d = fleetData(REPO).find((f) => f.node === NODE);
console.log('placa:', d.name, '·', d.house);
const plate = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}">${plateSVG(d)}</svg>`)).png().toBuffer();

async function apply(doc) {
  const V = doc.getRoot().listScenes()[0].listChildren().find((n) => n.getName() === NODE);
  let dropped = 0;
  V.traverse((n) => { const m = n.getMesh(); if (!m) return; for (const p of m.listPrimitives()) if (DROP.includes(p.getMaterial()?.getName())) { const mt = p.getMaterial(); m.removePrimitive(p); p.dispose(); if (!mt.listParents().some((x) => x.propertyType === 'Primitive')) mt.dispose(); dropped++; } });
  const nn = V.listChildren().find((c) => c.getName() === NODE + '_name');
  if (nn) {
    const p = nn.getMesh().listPrimitives()[0], tex = p.getMaterial().getBaseColorTexture(), [AW, AH] = tex.getSize(), U = p.getAttribute('TEXCOORD_0');
    let u0 = 1, u1 = 0, v0 = 1, v1 = 0; const t = [0, 0];
    for (let i = 0; i < U.getCount(); i++) { U.getElement(i, t); u0 = Math.min(u0, t[0]); u1 = Math.max(u1, t[0]); v0 = Math.min(v0, t[1]); v1 = Math.max(v1, t[1]); }
    const sc = AW / 2048, tw = Math.round(TILE_W * sc), th = Math.round(TILE_H * sc);
    const left = Math.floor(((u0 + u1) / 2) * AW / tw) * tw, top = Math.floor(((v0 + v1) / 2) * AH / th) * th;
    const tile = await sharp(plate).resize(tw, th).png().toBuffer();
    const cleared = await sharp(Buffer.from(tex.getImage())).ensureAlpha().composite([{ input: { create: { width: tw, height: th, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }, left, top, blend: 'clear' }]).png().toBuffer();
    tex.setImage(new Uint8Array(await sharp(cleared).composite([{ input: tile, left, top }]).png({ compressionLevel: 9 }).toBuffer()));
    console.log('atlas', AW, 'x', AH, 'recuadro en', left, top);
  }
  console.log('primitivas quitadas', dropped);
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const full = await io.read(process.env.F); await apply(full); await io.write(`${OUT}/ships45.glb`, full);
if (process.env.LITEF) { const io2 = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE); const lite = await io2.read(process.env.LITEF); await apply(lite); await io2.write(`${OUT}/ships45_lite.glb`, lite); }
