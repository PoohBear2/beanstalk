/**
 * The beanstalk character as plain shapes, so the app, tests and any export draw the very same picture.
 * One bean, one face; only the stalk above it changes with the stage, which is what makes it read as growing.
 */
export type Mood = 'happy' | 'calm' | 'cheer';
export type BeanId = 'butter' | 'peach' | 'mint' | 'sky' | 'lilac' | 'cocoa';
export type LeafId = 'green' | 'teal' | 'lime';
export type WearId = 'none' | 'glasses' | 'bow' | 'bowtie';

export const BEANS: Record<BeanId, { label: string; bean: string; shade: string; line: string }> = {
  butter: { label: 'Butter', bean: '#FFE9C2', shade: '#F4CF94', line: '#E2B36E' },
  peach: { label: 'Peach', bean: '#FFD6C4', shade: '#F5AE94', line: '#DE8C6E' },
  mint: { label: 'Mint', bean: '#D9F3DF', shade: '#A9DDB8', line: '#7FC295' },
  sky: { label: 'Sky', bean: '#D6EAFB', shade: '#A9CEEF', line: '#82B0DC' },
  lilac: { label: 'Lilac', bean: '#E8DEFA', shade: '#C6B3EC', line: '#A48FD6' },
  cocoa: { label: 'Cocoa', bean: '#DDB993', shade: '#BC9068', line: '#9C7148' },
};
export const LEAVES: Record<LeafId, { label: string; stem: string; stemDark: string; leaf: string; leafDark: string; leafLight: string }> = {
  green: { label: 'Green', stem: '#3DAA6C', stemDark: '#2A8752', leaf: '#5CC486', leafDark: '#2F9A62', leafLight: '#9BE0B4' },
  teal: { label: 'Teal', stem: '#2FA39A', stemDark: '#1F7F78', leaf: '#4FC4B8', leafDark: '#2A968C', leafLight: '#A5E6DD' },
  lime: { label: 'Lime', stem: '#7DB83A', stemDark: '#5E962A', leaf: '#A2D455', leafDark: '#74AE32', leafLight: '#D3EE9E' },
};
export const WEARS: Record<WearId, string> = { none: 'None', glasses: 'Glasses', bow: 'Bow', bowtie: 'Bow tie' };

export const MAX_STAGE = 6;
const INK = '#2A2320';
const CHEEK = '#FF9C8A';

export type Shape =
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number; opacity?: number; tf?: string }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; opacity?: number; tf?: string }
  | { t: 'g'; tf: string; kids: Shape[] };

export interface Art { minX: number; minY: number; width: number; height: number; shapes: Shape[] }

/** Where the stalk tops out at each stage, and how many leaves grow along it below the top pair. */
const STALK: readonly { topY: number; side: number }[] = [
  { topY: 418, side: 0 }, { topY: 330, side: 0 }, { topY: 260, side: 0 }, { topY: 190, side: 1 },
  { topY: 120, side: 2 }, { topY: -90, side: 4 }, { topY: -330, side: 6 },
];
const BASE = { x: 512, y: 470 };

export function clampStage(stage: number): number {
  return Math.max(0, Math.min(MAX_STAGE, Math.round(stage) || 0));
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const circle = (cx: number, cy: number, r: number, fill: string, opacity?: number): Shape => ({ t: 'ellipse', cx, cy, rx: r, ry: r, fill, ...(opacity === undefined ? {} : { opacity }) });

function leaf(c: (typeof LEAVES)[LeafId], x: number, y: number, rot: number, s: number, flip: boolean): Shape {
  return {
    t: 'g', tf: `translate(${r1(x)} ${r1(y)}) rotate(${rot}) scale(${flip ? -s : s} ${s})`, kids: [
      { t: 'path', d: 'M0 0 C 28 -58 104 -92 176 -64 C 150 4 86 42 0 0 Z', fill: c.leaf },
      { t: 'path', d: 'M0 0 C 60 -8 120 -34 176 -64 C 150 4 86 42 0 0 Z', fill: c.leafDark },
      { t: 'path', d: 'M10 -4 C 62 -22 112 -42 160 -60', stroke: c.leafLight, sw: 7, opacity: 0.8 },
    ],
  };
}

function cloud(x: number, y: number, s: number, opacity: number): Shape {
  return {
    t: 'g', tf: `translate(${x} ${y}) scale(${s})`, kids: [
      { t: 'ellipse', cx: 0, cy: 34, rx: 190, ry: 50, fill: '#DCEBF7', opacity },
      circle(-112, 0, 62, '#EAF4FC', opacity), circle(-30, -42, 84, '#EAF4FC', opacity), circle(74, -30, 72, '#EAF4FC', opacity), circle(140, 8, 54, '#EAF4FC', opacity),
      { t: 'ellipse', cx: 0, cy: 22, rx: 178, ry: 44, fill: '#EAF4FC', opacity },
      { t: 'path', d: 'M-70 -84 C -40 -112 10 -112 36 -88', stroke: '#FFFFFF', sw: 12, opacity: 0.9 },
    ],
  };
}

function sparkle(x: number, y: number, s: number): Shape {
  return { t: 'path', d: `M0 ${-s} Q 0 0 ${s} 0 Q 0 0 0 ${s} Q 0 0 ${-s} 0 Q 0 0 0 ${-s} Z`, fill: '#FFC94D', tf: `translate(${x} ${y})` };
}

function bowShape(x: number, y: number, rot: number, s: number, fill: string, knot: string): Shape {
  return {
    t: 'g', tf: `translate(${x} ${y}) rotate(${rot}) scale(${s})`, kids: [
      { t: 'path', d: 'M0 0 C -30 -46 -84 -44 -80 0 C -84 44 -30 46 0 0 Z', fill },
      { t: 'path', d: 'M0 0 C 30 -46 84 -44 80 0 C 84 44 30 46 0 0 Z', fill },
      { t: 'path', d: 'M-62 -8 C -48 -18 -30 -14 -18 -4', stroke: '#FFFFFF', sw: 6, opacity: 0.5 },
      circle(0, 0, 19, knot),
    ],
  };
}

/** The whole character at a growth stage (0 seed to 6 full beanstalk), in the colours and outfit chosen. */
export function buddyArt(stageIn: number, look: { bean: BeanId; leaf: LeafId; wear: WearId }, mood: Mood = 'happy'): Art {
  const stage = clampStage(stageIn);
  const b = BEANS[look.bean] ?? BEANS.butter;
  const c = LEAVES[look.leaf] ?? LEAVES.green;
  const { topY, side } = STALK[stage] as (typeof STALK)[number];
  const topX = stage === 0 ? 516 : 530;

  // The stalk: gentle S-bends through evenly spaced joints, each joint carrying one leaf.
  const n = side + 1;
  const joints: { x: number; y: number }[] = [];
  for (let i = 1; i <= n; i++) joints.push(i === n ? { x: topX, y: topY } : { x: BASE.x + (i % 2 ? 18 : -14), y: BASE.y - ((BASE.y - topY) * i) / n });
  let stem = `M${BASE.x} ${BASE.y}`;
  let from = BASE;
  for (const j of joints) {
    const h = (from.y - j.y) / 2;
    stem += ` C ${from.x} ${r1(from.y - h)} ${j.x} ${r1(j.y + h)} ${j.x} ${r1(j.y)}`;
    from = j;
  }
  const thick = stage >= 5 ? 46 : 40;

  const shapes: Shape[] = [{ t: 'ellipse', cx: 506, cy: 838, rx: 230, ry: 26, fill: '#000000', opacity: 0.1 }];
  if (stage === MAX_STAGE) shapes.push(cloud(500, topY + 130, 1, 1), cloud(250, topY + 420, 0.42, 0.9), cloud(790, topY + 560, 0.36, 0.85));
  shapes.push({ t: 'path', d: stem, stroke: c.stemDark, sw: thick }, { t: 'path', d: stem, stroke: c.stem, sw: thick - 14, tf: 'translate(-4 0)' });

  // Side leaves, biggest at the bottom, alternating with the bends.
  for (let i = 0; i < side; i++) {
    const j = joints[i] as { x: number; y: number };
    const left = j.x < BASE.x;
    const s = 0.62 + 0.18 * (1 - i / Math.max(1, side));
    if (stage === MAX_STAGE && (i === 1 || i === 3)) {
      // A bean pod hanging under this joint's leaf, where the stalk is otherwise bare.
      const d = left ? -1 : 1;
      shapes.push({
        t: 'g', tf: `translate(${j.x + d * 46} ${r1(j.y + 26)}) rotate(${d * -16}) scale(0.82)`, kids: [
          { t: 'path', d: `M${d * -40} -30 C ${d * -16} -30 0 -16 0 6`, stroke: c.stemDark, sw: 10 },
          { t: 'path', d: 'M0 0 C 26 6 34 60 26 120 C 22 150 8 168 0 176 C -10 160 -20 140 -22 110 C -26 60 -18 10 0 0 Z', fill: c.leaf },
          { t: 'path', d: 'M0 0 C 26 6 34 60 26 120 C 22 150 8 168 0 176 C 12 120 12 50 0 0 Z', fill: c.leafDark },
          circle(1, 46, 13, c.leafLight, 0.6), circle(2, 86, 14, c.leafLight, 0.6), circle(1, 124, 12, c.leafLight, 0.6),
        ],
      });
    }
    shapes.push(leaf(c, j.x + (left ? -6 : 6), j.y, left ? 14 : -16, s, left));
  }
  if (stage >= 5) {
    const j = joints[side - 2] as { x: number; y: number };
    const d = j.x < BASE.x ? 1 : -1;
    shapes.push({ t: 'path', d: 'M0 0 C 30 -10 62 -30 62 -62 C 62 -88 30 -92 26 -70 C 23 -55 40 -50 45 -61', stroke: c.stem, sw: 9, tf: `translate(${j.x + d * 12} ${r1(j.y - 8)}) scale(${d} 1)` });
  }

  // The top: one leaf as a sprout, a pair from then on; a tiny one while still a seed.
  if (stage === 0) shapes.push(leaf(c, topX - 2, topY + 4, -24, 0.36, false));
  else {
    shapes.push(leaf(c, topX - 2, topY + 6, -18, 1, false));
    if (stage >= 2) shapes.push(leaf(c, topX - 6, topY + 16, -6, 0.82, true));
  }
  if (stage >= 5) {
    const fx = topX - 2, fy = topY - 4;
    for (let k = 0; k < 5; k++) {
      const a = (Math.PI * 2 * k) / 5 - Math.PI / 2;
      shapes.push(circle(r1(fx + Math.cos(a) * 25), r1(fy + Math.sin(a) * 25), 21, k % 2 ? '#FFB3C9' : '#FFC6D6'));
    }
    shapes.push(circle(fx, fy, 15, '#FFC94D'), circle(fx - 4, fy - 4, 5, '#FFE7A3'));
  }
  if (stage === MAX_STAGE) shapes.push(sparkle(690, topY - 60, 30), sparkle(300, topY + 20, 22), sparkle(742, topY + 250, 18));

  // The bean itself: never changes shape or size.
  const face: Shape[] = [
    { t: 'path', d: 'M232 640 C 226 500 350 438 506 440 C 668 442 786 520 778 660 C 770 792 650 842 520 836 C 470 834 446 806 400 812 C 300 826 238 760 232 640 Z', fill: b.shade },
    { t: 'path', d: 'M240 628 C 238 500 356 446 506 448 C 660 450 770 524 764 648 C 758 764 648 812 524 808 C 474 806 448 778 402 784 C 310 796 242 736 240 628 Z', fill: b.bean },
    { t: 'path', d: 'M306 566 C 330 506 404 478 470 478', stroke: '#FFFFFF', sw: 22, opacity: 0.55 },
    { t: 'path', d: 'M430 800 C 446 786 470 786 492 800', stroke: b.line, sw: 9, opacity: 0.7 },
    { t: 'ellipse', cx: 372, cy: 672, rx: 36, ry: 24, fill: CHEEK, opacity: 0.55 },
    { t: 'ellipse', cx: 636, cy: 664, rx: 36, ry: 24, fill: CHEEK, opacity: 0.55 },
    ...(look.wear === 'glasses' ? [circle(428, 614, 43, '#FFFFFF', 0.3), circle(580, 608, 43, '#FFFFFF', 0.3)] : []),
    { t: 'ellipse', cx: 428, cy: 616, rx: 21, ry: 25, fill: INK }, circle(435, 607, 7, '#FFFFFF'),
    { t: 'ellipse', cx: 580, cy: 610, rx: 21, ry: 25, fill: INK }, circle(587, 601, 7, '#FFFFFF'),
  ];
  if (mood === 'cheer') face.push({ t: 'path', d: 'M452 668 C 470 706 532 706 552 664 C 520 676 484 678 452 668 Z', fill: INK }, { t: 'path', d: 'M478 690 C 496 700 520 698 532 686 C 514 684 494 684 478 690 Z', fill: CHEEK });
  else if (mood === 'calm') face.push({ t: 'path', d: 'M468 676 C 490 686 514 686 536 674', stroke: INK, sw: 13 });
  else face.push({ t: 'path', d: 'M456 666 C 478 698 528 698 550 662', stroke: INK, sw: 14 });

  if (look.wear === 'glasses') {
    face.push(
      { t: 'path', d: 'M385 614 a 43 43 0 1 0 86 0 a 43 43 0 1 0 -86 0 Z', stroke: INK, sw: 10 },
      { t: 'path', d: 'M537 608 a 43 43 0 1 0 86 0 a 43 43 0 1 0 -86 0 Z', stroke: INK, sw: 10 },
      { t: 'path', d: 'M471 610 C 490 599 518 597 537 604', stroke: INK, sw: 10 },
    );
  } else if (look.wear === 'bow') face.push(bowShape(326, 498, -32, 0.9, '#FF7A9C', '#E85A82'));
  else if (look.wear === 'bowtie') face.push(bowShape(506, 752, 0, 0.66, '#4B8DF0', '#2F6FD0'));
  shapes.push({ t: 'g', tf: 'rotate(-8 500 640)', kids: face });

  // Square up to stage 4, so it drops into the same slots as before; taller after that.
  const minY = stage >= 5 ? topY - 150 : -20;
  return { minX: 60, minY, width: 900, height: 880 - minY, shapes };
}

function shapeSvg(s: Shape): string {
  const tf = 'tf' in s && s.tf ? ` transform="${s.tf}"` : '';
  const op = 'opacity' in s && s.opacity !== undefined ? ` opacity="${s.opacity}"` : '';
  if (s.t === 'g') return `<g${tf}>${s.kids.map(shapeSvg).join('')}</g>`;
  if (s.t === 'ellipse') return `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="${s.fill}"${op}${tf}/>`;
  return `<path d="${s.d}" fill="${s.fill ?? 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.sw ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ''}${op}${tf}/>`;
}

/** The same picture as an SVG document, for exports and for checking the art outside the app. */
export function buddySvg(art: Art, widthPx: number): string {
  const h = Math.round((widthPx * art.height) / art.width);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${widthPx}" height="${h}" viewBox="${art.minX} ${art.minY} ${art.width} ${art.height}">${art.shapes.map(shapeSvg).join('')}</svg>`;
}
