import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.join(dir, 'worldmap.webp');

const zoom = Math.max(...fs.readdirSync(dir, { withFileTypes: true })
  .filter(e => e.isDirectory() && /^\d+$/.test(e.name))
  .map(e => +e.name));
if (!Number.isFinite(zoom)) { throw new Error('No zoom level directories found.'); }
const zoomDir = path.join(dir, `${zoom}`);

const tiles = fs.readdirSync(zoomDir)
  .map(name => name.match(/^(\d+)_(\d+)\.webp$/))
  .filter(Boolean)
  .map(m => ({ file: path.join(zoomDir, m[0]), x: +m[1], y: +m[2] }));
if (!tiles.length) { throw new Error(`No tiles found in ${zoomDir}.`); }

const { width: tileSize } = await sharp(tiles[0].file).metadata();
const width = (Math.max(...tiles.map(t => t.x)) + 1) * tileSize;
const height = (Math.max(...tiles.map(t => t.y)) + 1) * tileSize;

await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(tiles.map(t => ({ input: t.file, left: t.x * tileSize, top: t.y * tileSize })))
  .webp({ quality: 90 })
  .toFile(outFile);

console.log(`Saved ${outFile}`);
