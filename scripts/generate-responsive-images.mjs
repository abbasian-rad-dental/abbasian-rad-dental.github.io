import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const srcDir = path.join(root, 'src', 'assets', 'images');
const outDir = path.join(root, 'public', 'images');

await fs.mkdir(outDir, { recursive: true });

const images = [
  ['clinic_hero_suite_1797058816164.jpg', 'clinic-hero'],
  ['clinic_consultation_office_1797058815991.jpg', 'clinic-consultation'],
  ['clinic_digital_equipment_1797058817109.jpg', 'clinic-equipment'],
  ['clinic_waiting_lounge_1797058817155.jpg', 'clinic-waiting'],
];

const widths = [480, 800, 1200];

for (const [file, name] of images) {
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
