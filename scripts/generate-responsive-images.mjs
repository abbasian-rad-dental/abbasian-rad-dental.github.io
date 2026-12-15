import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const srcDir = path.join(root, 'src', 'assets', 'images');
const outDir = path.join(root, 'public', 'images');

await fs.mkdir(outDir, { recursive: true });

const images = [
  { file: 'clinic-hero-operatory.jpg', name: 'clinic-hero', widths: [480, 800, 1200] },
  { file: 'doctor-clinic-hero.jpg', name: 'doctor-clinic-hero', widths: [400, 640, 960] },
  { file: 'clinic-consultation-desk.jpg', name: 'clinic-consultation', widths: [480, 800, 1200] },
  { file: 'clinic-equipment-suite.jpg', name: 'clinic-equipment', widths: [480, 800, 1200] },
  { file: 'clinic-waiting-lounge.jpg', name: 'clinic-waiting', widths: [480, 800, 1200] },
  { file: 'clinic-treatment-room.jpg', name: 'clinic-treatment', widths: [480, 800, 1116] },
  { file: 'doctor-abbasian-rad.jpg', name: 'doctor-portrait', widths: [400, 640, 800] },
];

for (const { file, name, widths } of images) {
  const input = path.join(srcDir, file);
  const meta = await sharp(input).metadata();
  for (const width of widths) {
    if (width > meta.width) continue;
    const output = path.join(outDir, `${name}-${width}.webp`);
    const info = await sharp(input)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(output);
    console.log(`${name}-${width}.webp  ${Math.round(info.size / 1024)} KB`);
  }
}
