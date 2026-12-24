// The Beanstalk character: a sprouting bean. Drawn by hand as bezier paths in a 1000 x 1000 box,
// bean centred near (500, 640). `leaves` 1-4 grows the stalk. Colours come from the app theme.
const C = { bean: '#FFE9C2', beanShade: '#F4CF94', beanLine: '#E2B36E', cheek: '#FF9C8A', ink: '#2A2320', stem: '#3DAA6C', stemDark: '#2A8752', leaf: '#5CC486', leafDark: '#2F9A62', leafLight: '#9BE0B4' };
function bean({ leaves = 2, mood = 'smile', shadow = true, c = C } = {}) {
  const n = Math.max(1, Math.min(4, leaves));
  // stalk grows taller with each leaf; it leans and wobbles a little, like a real seedling
  const topY = [330, 260, 190, 120][n - 1];
  const stem = `M512 470 C 500 ${430} 540 ${topY + 150} 520 ${topY + 80} C 508 ${topY + 40} 520 ${topY + 20} 532 ${topY}`;
  const leaf = (x, y, rot, s, flip) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})">
    <path d="M0 0 C 28 -58 104 -92 176 -64 C 150 4 86 42 0 0 Z" fill="${c.leaf}"/>
    <path d="M0 0 C 60 -8 120 -34 176 -64 C 150 4 86 42 0 0 Z" fill="${c.leafDark}"/>
    <path d="M10 -4 C 62 -22 112 -42 160 -60" fill="none" stroke="${c.leafLight}" stroke-width="7" stroke-linecap="round" opacity=".8"/></g>`;
  const all = [
    leaf(528, topY + 6, -18, 1.0, false),
    leaf(524, topY + 16, -6, 0.82, true),
    leaf(520, topY + 150, -30, 0.78, false),
    leaf(512, topY + 250, -12, 0.66, true),
  ];
  const order = n === 1 ? [0] : n === 2 ? [0, 1] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
  const mouth = mood === 'cheer'
    ? `<path d="M452 668 C 470 706 532 706 552 664 C 520 676 484 678 452 668 Z" fill="${c.ink}"/><path d="M478 690 C 496 700 520 698 532 686 C 514 684 494 684 478 690 Z" fill="${c.cheek}"/>`
    : mood === 'calm' ? `<path d="M468 676 C 490 686 514 686 536 674" fill="none" stroke="${c.ink}" stroke-width="13" stroke-linecap="round"/>`
    : `<path d="M456 666 C 478 698 528 698 550 662" fill="none" stroke="${c.ink}" stroke-width="14" stroke-linecap="round"/>`;
  return `
  ${shadow ? `<ellipse cx="506" cy="838" rx="230" ry="26" fill="#000" opacity=".10"/>` : ''}
  <path d="${stem}" fill="none" stroke="${c.stemDark}" stroke-width="40" stroke-linecap="round"/>
  <path d="${stem}" fill="none" stroke="${c.stem}" stroke-width="26" stroke-linecap="round" transform="translate(-4 0)"/>
  ${order.map((i) => all[i]).join('')}
  <g transform="rotate(-8 500 640)">
    <path d="M232 640 C 226 500 350 438 506 440 C 668 442 786 520 778 660 C 770 792 650 842 520 836 C 470 834 446 806 400 812 C 300 826 238 760 232 640 Z" fill="${c.beanShade}"/>
    <path d="M240 628 C 238 500 356 446 506 448 C 660 450 770 524 764 648 C 758 764 648 812 524 808 C 474 806 448 778 402 784 C 310 796 242 736 240 628 Z" fill="${c.bean}"/>
    <path d="M306 566 C 330 506 404 478 470 478" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" opacity=".55"/>
    <path d="M430 800 C 446 786 470 786 492 800" fill="none" stroke="${c.beanLine}" stroke-width="9" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="372" cy="672" rx="36" ry="24" fill="${c.cheek}" opacity=".55"/>
    <ellipse cx="636" cy="664" rx="36" ry="24" fill="${c.cheek}" opacity=".55"/>
    <ellipse cx="428" cy="616" rx="21" ry="25" fill="${c.ink}"/><circle cx="435" cy="607" r="7" fill="#fff"/>
    <ellipse cx="580" cy="610" rx="21" ry="25" fill="${c.ink}"/><circle cx="587" cy="601" r="7" fill="#fff"/>
    ${mouth}
  </g>`;
}
module.exports = { bean, C };
