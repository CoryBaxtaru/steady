// Downloads the exercise photos the app uses from the public-domain dataset
// github.com/yuhonas/free-exercise-db and writes small WebP copies into
// src/assets/exercises/.
//
// It reads src/data/exercises.ts and fetches every `photo: '...'` it finds,
// so only exercises the app actually uses are bundled.
//
// Run with:  npm run images

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';
const rawDir = path.join(root, '.cache', 'photos');
const outDir = path.join(root, 'src', 'assets', 'exercises');
const WIDTH = 640;
const QUALITY = 68;

const data = readFileSync(path.join(root, 'src', 'data', 'exercises.ts'), 'utf8');
const ids = [...new Set([...data.matchAll(/photo:\s*'([^']+)'/g)].map((m) => m[1]))];

mkdirSync(rawDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

let bytes = 0;
const wanted = new Set();

for (const id of ids) {
  for (const n of [0, 1]) {
    const raw = path.join(rawDir, `${id}-${n}.jpg`);
    if (!existsSync(raw)) {
      const res = await fetch(`${SOURCE}/${encodeURIComponent(id)}/${n}.jpg`);
      if (!res.ok) {
        console.error(`✗ ${id}/${n}.jpg — HTTP ${res.status}. Check the folder name in the dataset.`);
        process.exitCode = 1;
        continue;
      }
      writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
    }
    const name = `${id}-${n}.webp`;
    wanted.add(name);
    const out = await sharp(raw)
      // Almost every photo is already 3:2. The few that are not get dark bars
      // instead of being cropped, so no part of the movement is cut off.
      .resize({ width: WIDTH, height: Math.round((WIDTH * 2) / 3), fit: 'contain', background: '#16181a' })
      .webp({ quality: QUALITY })
      .toBuffer();
    writeFileSync(path.join(outDir, name), out);
    bytes += out.length;
  }
  console.log(`✓ ${id}`);
}

// Remove photos of exercises that are no longer in the library.
for (const file of readdirSync(outDir)) {
  if (file.endsWith('.webp') && !wanted.has(file)) {
    rmSync(path.join(outDir, file));
    console.log(`− removed unused ${file}`);
  }
}

console.log(`\n${ids.length} exercises, ${wanted.size} photos, ${(bytes / 1024 / 1024).toFixed(2)} MB total`);
