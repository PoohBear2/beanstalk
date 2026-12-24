// The two App Store Connect "Header and Search Results" images. Apple crops them differently per
// device and orientation, so everything that matters sits in the middle.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { bean } = createRequire(import.meta.url)('./bean.cjs');
const F = '/Users/jerryzhou/apps_I_build/beanstalk/node_modules/@expo-google-fonts/nunito';
const fonts = `@font-face{font-family:Nunito;font-weight:900;src:url(file://${F}/900Black/Nunito_900Black.ttf)}@font-face{font-family:Nunito;font-weight:700;src:url(file://${F}/700Bold/Nunito_700Bold.ttf)}`;
const bands = (w, h) => {
  const band = (y0, y1, o) => `<path d="M0 ${h * y0} C ${w * 0.35} ${h * (y0 - 0.34)}, ${w * 0.6} ${h * (y0 - 0.5)}, ${w} ${h * (y0 - 0.56)} L ${w} ${h * (y1 - 0.56)} C ${w * 0.6} ${h * (y1 - 0.5)}, ${w * 0.35} ${h * (y1 - 0.34)}, 0 ${h * y1} Z" fill="#2FA86B" fill-opacity="${o}"/>`;
  return `<svg style="position:absolute;inset:0" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${band(1.3, 1.55, 0.09)}${band(1.08, 1.3, 0.15)}${band(0.86, 1.08, 0.09)}</svg>`;
};
const beanSvg = (px, opts) => `<svg width="${px}" height="${px}" viewBox="120 40 780 840" xmlns="http://www.w3.org/2000/svg">${bean(opts)}</svg>`;
const page = (w, h, body) => `<!doctype html><meta charset="utf-8"><style>${fonts}html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#FFF9F0;font-family:Nunito,sans-serif;color:#1F2A24}.c{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}h1,p{margin:0}</style>${bands(w, h)}${body}`;

// Header 3840 x 1646: bean and name side by side, inside the middle ~1900 px.
writeFileSync('header.html', page(3840, 1646, `<div class="c"><div style="display:flex;align-items:center;gap:70px">
  ${beanSvg(760, { leaves: 3, mood: 'cheer' })}
  <div><h1 style="font-size:250px;font-weight:900;letter-spacing:-4px;line-height:1">Beanstalk</h1>
  <p style="font-size:104px;font-weight:700;color:#2FA86B;margin-top:26px">How tall will you be?</p></div>
</div></div>`));

// Search results 3840 x 2560: question on top, bean, the kind of answer the app gives.
writeFileSync('search.html', page(3840, 2560, `<div class="c"><div style="display:flex;flex-direction:column;align-items:center;width:2000px;text-align:center">
  <h1 style="font-size:196px;font-weight:900;letter-spacing:-3px;line-height:1.02;white-space:nowrap">How tall will you be?</h1>
  <div style="margin:50px 0 40px">${beanSvg(900, { leaves: 3, mood: 'cheer' })}</div>
  <div style="background:#E3F5EA;border-radius:90px;padding:44px 110px"><p style="font-size:190px;font-weight:900;line-height:1">170–183 cm</p></div>
  <p style="font-size:100px;font-weight:700;color:#2FA86B;margin-top:50px">A real method. An honest range.</p>
</div></div>`));
