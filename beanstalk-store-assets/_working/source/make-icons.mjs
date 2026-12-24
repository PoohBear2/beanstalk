import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { bean } = createRequire(import.meta.url)('./bean.cjs');
const page = (body) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1024px;height:1024px;background:transparent;overflow:hidden}</style>${body}`;
const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${inner}</svg>`;
// Warm sunny tile: stands apart from the greens and blues of the health category, and lets the green stalk show.
const tileBg = `<rect width="1024" height="1024" fill="#FFB23F"/>`;
const placed = (scale, dy, opts) => `<g transform="translate(512 ${512 + dy}) scale(${scale}) translate(-500 -500)">${bean(opts)}</g>`;
writeFileSync('icon.html', page(svg(tileBg + placed(1.24, -10, { leaves: 2, mood: 'smile' }))));
writeFileSync('icon-foreground.html', page(svg(placed(0.62, 10, { leaves: 2, mood: 'smile', shadow: false }))));
writeFileSync('icon-background.html', page(svg(tileBg)));
const mono = { bean: '#000', beanShade: '#000', beanLine: '#000', cheek: '#000', ink: 'transparent', stem: '#000', stemDark: '#000', leaf: '#000', leafDark: '#000', leafLight: '#000' };
writeFileSync('icon-monochrome.html', page(svg(placed(0.62, 10, { leaves: 2, shadow: false, c: mono }))));
writeFileSync('splash.html', page(svg(placed(0.86, 10, { leaves: 2, mood: 'smile' }))));
