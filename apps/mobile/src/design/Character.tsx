import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/**
 * The sprouting bean. `stage` 0-4 grows the stalk a leaf at a time as a streak builds; `mood` changes the mouth.
 * Its colours are its own (it looks the same in light and dark). Same drawing as the app icon.
 */
const C = { bean: '#FFE9C2', beanShade: '#F4CF94', beanLine: '#E2B36E', cheek: '#FF9C8A', ink: '#2A2320', stem: '#3DAA6C', stemDark: '#2A8752', leaf: '#5CC486', leafDark: '#2F9A62', leafLight: '#9BE0B4' };

function Leaf({ x, y, rot, s, flip }: { x: number; y: number; rot: number; s: number; flip?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
      <Path d="M0 0 C 28 -58 104 -92 176 -64 C 150 4 86 42 0 0 Z" fill={C.leaf} />
      <Path d="M0 0 C 60 -8 120 -34 176 -64 C 150 4 86 42 0 0 Z" fill={C.leafDark} />
      <Path d="M10 -4 C 62 -22 112 -42 160 -60" fill="none" stroke={C.leafLight} strokeWidth={7} strokeLinecap="round" opacity={0.8} />
    </G>
  );
}

export function Character({ size = 140, stage = 1, mood = 'happy' }: { size?: number; stage?: number; mood?: 'happy' | 'calm' | 'cheer' }) {
  const n = Math.max(1, Math.min(4, Math.round(stage) || 1));
  const topY = [330, 260, 190, 120][n - 1] as number;
  const stem = `M512 470 C 500 430 540 ${topY + 150} 520 ${topY + 80} C 508 ${topY + 40} 520 ${topY + 20} 532 ${topY}`;
  const leaves = [
    <Leaf key="a" x={528} y={topY + 6} rot={-18} s={1} />,
    <Leaf key="b" x={524} y={topY + 16} rot={-6} s={0.82} flip />,
    <Leaf key="c" x={520} y={topY + 150} rot={-30} s={0.78} />,
    <Leaf key="d" x={512} y={topY + 250} rot={-12} s={0.66} flip />,
  ].slice(0, n);
  return (
    <Svg width={size} height={size} viewBox="120 60 780 820" accessibilityLabel="Bean sprout">
      <Ellipse cx={506} cy={838} rx={230} ry={26} fill="#000" opacity={0.1} />
      <Path d={stem} fill="none" stroke={C.stemDark} strokeWidth={40} strokeLinecap="round" />
      <Path d={stem} fill="none" stroke={C.stem} strokeWidth={26} strokeLinecap="round" transform="translate(-4 0)" />
      {leaves}
      <G transform="rotate(-8 500 640)">
        <Path d="M232 640 C 226 500 350 438 506 440 C 668 442 786 520 778 660 C 770 792 650 842 520 836 C 470 834 446 806 400 812 C 300 826 238 760 232 640 Z" fill={C.beanShade} />
        <Path d="M240 628 C 238 500 356 446 506 448 C 660 450 770 524 764 648 C 758 764 648 812 524 808 C 474 806 448 778 402 784 C 310 796 242 736 240 628 Z" fill={C.bean} />
        <Path d="M306 566 C 330 506 404 478 470 478" fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" opacity={0.55} />
        <Path d="M430 800 C 446 786 470 786 492 800" fill="none" stroke={C.beanLine} strokeWidth={9} strokeLinecap="round" opacity={0.7} />
        <Ellipse cx={372} cy={672} rx={36} ry={24} fill={C.cheek} opacity={0.55} />
        <Ellipse cx={636} cy={664} rx={36} ry={24} fill={C.cheek} opacity={0.55} />
        <Ellipse cx={428} cy={616} rx={21} ry={25} fill={C.ink} /><Circle cx={435} cy={607} r={7} fill="#fff" />
        <Ellipse cx={580} cy={610} rx={21} ry={25} fill={C.ink} /><Circle cx={587} cy={601} r={7} fill="#fff" />
        {mood === 'cheer' ? (
          <>
            <Path d="M452 668 C 470 706 532 706 552 664 C 520 676 484 678 452 668 Z" fill={C.ink} />
            <Path d="M478 690 C 496 700 520 698 532 686 C 514 684 494 684 478 690 Z" fill={C.cheek} />
          </>
        ) : mood === 'calm' ? (
          <Path d="M468 676 C 490 686 514 686 536 674" fill="none" stroke={C.ink} strokeWidth={13} strokeLinecap="round" />
        ) : (
          <Path d="M456 666 C 478 698 528 698 550 662" fill="none" stroke={C.ink} strokeWidth={14} strokeLinecap="round" />
        )}
      </G>
    </Svg>
  );
}
