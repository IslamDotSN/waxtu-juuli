/**
 * Convertit les captures de `assets/screens/<langue>/` en WebP dans `public/images/<langue>/`
 * et écrit leurs dimensions dans `src/config/screens.json`. À relancer après chaque changement de capture.
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const from = path.join(root, 'assets/screens');
const to = path.join(root, 'public/images');
const WIDTHS = [390, 780];

const manifest = {};
await rm(to, { recursive: true, force: true });
for (const locale of (await readdir(from)).filter((d) => !d.startsWith('.')).sort()) {
  await mkdir(path.join(to, locale), { recursive: true });
  manifest[locale] = {};
  for (const file of (await readdir(path.join(from, locale))).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort()) {
    const name = path.parse(file).name;
    const image = sharp(path.join(from, locale, file));
    const { width, height } = await image.metadata();
    for (const w of WIDTHS) {
      await image.clone().resize(w).webp({ quality: 86 }).toFile(path.join(to, locale, `${name}-${w}.webp`));
    }
    manifest[locale][name] = { width, height };
  }
}
await writeFile(path.join(root, 'src/config/screens.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(manifest);
