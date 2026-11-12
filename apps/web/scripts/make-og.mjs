// Draws public/og.png (1200x630), the image shown when a page is shared.
// Run by hand after a brand change: node apps/web/scripts/make-og.mjs
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const name = process.argv[2] ?? 'Beanstalk';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#fff8ec"/>
  <g transform="translate(760 70) scale(4)">
    <ellipse cx="60" cy="112" rx="34" ry="5" fill="#e7dcc6"/>
    <path d="M60 80 C58 62 60 48 60 34" fill="none" stroke="#4fb477" stroke-width="5" stroke-linecap="round"/>
    <path d="M60 46 C44 46 34 36 32 20 C48 20 60 30 60 46 Z" fill="#4fb477"/>
    <path d="M60 36 C62 20 74 10 90 10 C90 26 78 38 60 36 Z" fill="#1c7446"/>
    <path d="M30 92 C30 76 44 70 60 70 C76 70 90 76 90 92 C90 104 78 110 60 110 C42 110 30 104 30 92 Z" fill="#e9c48a"/>
    <circle cx="49" cy="88" r="3.4" fill="#2a2822"/><circle cx="71" cy="88" r="3.4" fill="#2a2822"/>
    <path d="M52 96 Q60 103 68 96" fill="none" stroke="#2a2822" stroke-width="2.6" stroke-linecap="round"/>
  </g>
  <text x="90" y="290" font-family="Arial Rounded MT Bold, Helvetica, Arial, sans-serif" font-size="120" font-weight="700" fill="#2a2822">${name}</text>
  <text x="94" y="370" font-family="Helvetica, Arial, sans-serif" font-size="44" fill="#5c574b">Honest height estimates.</text>
  <text x="94" y="428" font-family="Helvetica, Arial, sans-serif" font-size="44" fill="#5c574b">With the range, not just a number.</text>
</svg>`;
const out = fileURLToPath(new URL('../public/og.png', import.meta.url));
await writeFile(out, await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer());
console.log('wrote', out);
