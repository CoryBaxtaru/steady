// Draws the app icon (tall bar, short bar, tall bar = hard day, light day, hard day)
// and writes every size the home screen needs into public/.
//
// Run with:  npm run icons

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
mkdirSync(path.join(pub, 'icons'), { recursive: true });

const MAT = '#111315';
const EMBER = '#ff8a3c';
const SAGE = '#8ed1b1';

/** `scale` shrinks the bars toward the centre (maskable icons need a safe margin). */
function icon({ scale = 1, radius = 0 } = {}) {
  const bars = `
    <rect x="126" y="140" width="68" height="232" rx="20" fill="${EMBER}"/>
    <rect x="222" y="252" width="68" height="120" rx="20" fill="${SAGE}"/>
    <rect x="318" y="140" width="68" height="232" rx="20" fill="${EMBER}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${MAT}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${bars}</g>
</svg>`;
}

const png = (svg, size) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();

writeFileSync(path.join(pub, 'favicon.svg'), icon({ radius: 112 }));
writeFileSync(path.join(pub, 'icons', 'icon-192.png'), await png(icon({ radius: 112 }), 192));
writeFileSync(path.join(pub, 'icons', 'icon-512.png'), await png(icon({ radius: 112 }), 512));
writeFileSync(path.join(pub, 'icons', 'maskable-512.png'), await png(icon({ scale: 0.72 }), 512));
writeFileSync(path.join(pub, 'icons', 'apple-touch-icon.png'), await png(icon({ scale: 0.86 }), 180));

console.log('Icons written to public/');
