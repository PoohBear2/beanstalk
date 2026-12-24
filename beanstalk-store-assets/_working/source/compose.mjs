// compose.mjs <device: iphone|ipad> : writes one HTML page per screenshot; render.sh makes the PNGs.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const { bean } = createRequire(import.meta.url)('./bean.cjs');
const captions = JSON.parse(readFileSync('captions.json', 'utf8'));
const device = process.argv[2];
const D = device === 'ipad'
  ? { w: 2064, h: 2752, shotW: 1500, top: 560, h1: 140, h2: 66, radius: 70, bezel: 22, raw: 'ipad' }
  : { w: 1206, h: 2622, shotW: 972, top: 570, h1: 101, h2: 52, radius: 103, bezel: 19, raw: 'iphone' };
const BG = ['linear-gradient(180deg,#FFF9F0 0%,#E3F5EA 100%)', 'linear-gradient(180deg,#E3F5EA 0%,#FFF9F0 100%)', 'linear-gradient(180deg,#FFF0D6 0%,#FFF9F0 100%)'];
captions.forEach(([head, sub], i) => {
  const raw = `../raw/${D.raw}-${i + 1}.png`;
  if (!existsSync(raw)) { console.log('missing', raw); return; }
  const html = `<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:Nunito;font-weight:900;src:url(file:///Users/jerryzhou/apps_I_build/beanstalk/node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf)}
  @font-face{font-family:Nunito;font-weight:700;src:url(file:///Users/jerryzhou/apps_I_build/beanstalk/node_modules/@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf)}
  html,body{margin:0;width:${D.w}px;height:${D.h}px;overflow:hidden;background:${BG[i % BG.length]};font-family:Nunito,ui-rounded,-apple-system,Arial,sans-serif;color:#1F2A24}
  .head{position:absolute;top:${Math.round(D.top * 0.24)}px;left:0;right:0;text-align:center;padding:0 ${Math.round(D.w * 0.07)}px}
  h1{margin:0;font-size:${D.h1}px;line-height:1.05;font-weight:900;letter-spacing:-1px;text-wrap:balance}
  p{margin:${Math.round(D.h2 * 0.5)}px 0 0;font-size:${D.h2}px;font-weight:700;color:#2FA86B}
  .phone{position:absolute;top:${D.top}px;left:${(D.w - D.shotW) / 2 - D.bezel}px;width:${D.shotW}px;border:${D.bezel}px solid #1F2A24;border-radius:${D.radius}px;overflow:hidden;box-shadow:0 60px 120px rgba(31,42,36,.28);background:#FFF9F0}
  .phone img{display:block;width:100%}
  .sprout{position:absolute;right:${Math.round(D.w * 0.05)}px;top:${D.top - Math.round(D.h1 * 1.25)}px;width:${Math.round(D.h1 * 1.5)}px;transform:rotate(8deg)}
  </style>
  <div class="head"><h1>${head}</h1><p>${sub}</p></div>
  <div class="phone"><img src="${raw}"></div>`;
  writeFileSync(`shot-${device}-${i + 1}.html`, html);
});
console.log('composed', device);
