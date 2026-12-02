// Sustituye una nave de la flota por la exportada desde Blender (dic. 2026; primera: AKO_23 v3, 5,5 m con cabina nueva).
// Blender exporta el nodo raíz con la misma jerarquía y transformaciones que la flota (AKO_23 › AKO_23_hull › mallas).
// - Quita el nodo viejo y fusiona el nuevo (mismo nombre de nodo: partidas guardadas y fleet.js siguen valiendo).
// - CONTRAST: hornea en la textura base el contraste que en Blender va con un nodo Brillo/Contraste (no se exporta).
// - LITE=1: texturas de la nave a 512 px (flota ligera).
// Uso: NODE=AKO_23 SRC=ako_v3.glb F=ships45.glb OUT=x.glb [CONTRAST=0.35 BRIGHT=0.03 LITE=1] node tools/splice_ship.mjs
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, weld } from '@gltf-transform/functions';
import sharp from 'sharp';

const NODE = process.env.NODE, LITE = !!process.env.LITE, C = +(process.env.CONTRAST || 0), B = +(process.env.BRIGHT || 0);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
if (LITE) io.setVertexLayout(VertexLayout.SEPARATE);
const doc = await io.read(process.env.F), src = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.env.SRC);
const root = doc.getRoot(), scene = root.listScenes()[0];
const old = scene.listChildren().find((n) => n.getName() === NODE);
if (!old) throw new Error('no existe ' + NODE);
const idx = scene.listChildren().indexOf(old);
// texturas del origen: contraste en la base del casco y tamaño ligero
const hullMats = new Set();
src.getRoot().listScenes()[0].listChildren()[0].traverse((n) => { const m = n.getMesh(); if (m) for (const p of m.listPrimitives()) if (/hull/i.test(p.getMaterial()?.getName() || '')) hullMats.add(p.getMaterial()); });
const done = new Set();
for (const m of src.getRoot().listMaterials()) for (const [tex, kind] of [[m.getBaseColorTexture(), 'bc'], [m.getMetallicRoughnessTexture(), 'mr'], [m.getNormalTexture(), 'n'], [m.getEmissiveTexture(), 'em']]) {
  if (!tex || done.has(tex)) continue; done.add(tex);
  let img = sharp(Buffer.from(tex.getImage()));
  if (kind === 'bc' && hullMats.has(m) && C) img = img.linear(1 + C, (-0.5 * C + B) * 255);
  if (LITE) img = img.resize(512, 512);
  const isPng = tex.getMimeType() === 'image/png';
  tex.setImage(new Uint8Array(await (isPng ? img.png() : img.jpeg({ quality: 90 })).toBuffer()));
}
// Blender exporta el casco sin índices compartidos (un vértice por esquina): soldar antes de fusionar
await src.transform(weld({ tolerance: 0.0001, toleranceNormal: 0.02 }));
// fusionar y colocar el nodo nuevo en el sitio del viejo
const srcRootName = src.getRoot().listScenes()[0].listChildren()[0].getName();
mergeDocuments(doc, src);
const scenes = root.listScenes(), added = scenes[scenes.length - 1];
const fresh = added.listChildren().find((n) => n.getName() === srcRootName);
fresh.setName(NODE);
added.removeChild(fresh); added.dispose();
const gone = []; old.traverse((n) => gone.push(n)); for (const n of gone.reverse()) { const m = n.getMesh(); n.dispose(); if (m && !m.listParents().some((x) => x.propertyType === 'Node')) m.dispose(); }   // el subárbol entero, con sus mallas
const kids = scene.listChildren(); scene.removeChild(fresh);
for (const k of kids) scene.removeChild(k);
kids.filter((k) => k !== fresh).forEach((k, i) => { if (i === idx) scene.addChild(fresh); scene.addChild(k); });
if (!scene.listChildren().includes(fresh)) scene.addChild(fresh);
// un solo búfer
const bufs = root.listBuffers(); for (const a of root.listAccessors()) a.setBuffer(bufs[0]); for (const b of bufs.slice(1)) b.dispose();
await doc.transform(prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }));
await io.write(process.env.OUT, doc);
let tris = 0; fresh.traverse((n) => { const m = n.getMesh(); if (m) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() || 0) / 3; });
console.log(NODE, 'sustituida ·', tris, 'triángulos', LITE ? '(ligera)' : '');
