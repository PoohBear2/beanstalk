import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { bean } = createRequire(import.meta.url)('./bean.cjs');
const make = (name, w, h) => {
  const s = h / 500;
  // soft percentile bands rising left to right, like the in-app growth chart
  const band = (y0, y1, o) => `<path d="M0 ${h * y0} C ${w * 0.35} ${h * (y0 - 0.34)}, ${w * 0.6} ${h * (y0 - 0.5)}, ${w} ${h * (y0 - 0.56)} L ${w} ${h * (y1 - 0.56)} C ${w * 0.6} ${h * (y1 - 0.5)}, ${w * 0.35} ${h * (y1 - 0.34)}, 0 ${h * y1} Z" fill="#2FA86B" fill-opacity="${o}"/>`;
  writeFileSync(`${name}.html`, `<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:Nunito;font-weight:900;src:url(file:///Users/jerryzhou/apps_I_build/beanstalk/node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf)}
  @font-face{font-family:Nunito;font-weight:700;src:url(file:///Users/jerryzhou/apps_I_build/beanstalk/node_modules/@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf)}
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#FFF9F0;font-family:Nunito,ui-rounded,-apple-system,Arial,sans-serif;color:#1F2A24}
  svg.bg{position:absolute;inset:0}
  .t{position:absolute;left:${70 * s}px;top:${120 * s}px}
  h1{margin:0;font-size:${92 * s}px;font-weight:900;letter-spacing:-1px;line-height:1}
  p{margin:${18 * s}px 0 0;font-size:${40 * s}px;font-weight:700;color:#2FA86B}
  small{display:block;margin-top:${14 * s}px;font-size:${24 * s}px;font-weight:600;color:#5E6B63}
  svg.s{position:absolute;right:${50 * s}px;top:${20 * s}px;height:${470 * s}px}
  </style>
  <svg class="bg" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${band(1.25, 1.5, 0.10)}${band(1.05, 1.25, 0.16)}${band(0.85, 1.05, 0.10)}</svg>
  <div class="t"><h1>Beanstalk</h1><p>How tall will you be?</p><small>A real method. An honest range.</small></div>
  <svg class="s" viewBox="120 40 780 840" xmlns="http://www.w3.org/2000/svg">${bean({ leaves: 3, mood: 'cheer' })}</svg>`);
};
make('header-1024x500', 1024, 500);
make('header-1200x630', 1200, 630);
make('header-1500x500', 1500, 500);
