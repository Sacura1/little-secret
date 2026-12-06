import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/art', { recursive: true });
for (const name of ['bunny-atlas', 'bunny-sad', 'parcel-atlas', 'winter-room']) {
  await sharp(`art/source/${name}.png`).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(`public/art/${name}.webp`);
}
console.log('Optimized artwork without resizing, cropping, or changing the original PNGs.');
