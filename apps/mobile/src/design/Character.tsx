import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { useColors } from './theme';

/** The beanstalk sprout. `stage` 0-4 adds leaves as a streak grows; `mood` changes the face. */
export function Character({ size = 140, stage = 1, mood = 'happy' }: { size?: number; stage?: number; mood?: 'happy' | 'calm' | 'cheer' }) {
  const c = useColors();
  const s = Math.max(0, Math.min(4, Math.round(stage)));
  const leaf = (x: number, y: number, flip: boolean, key: string) => (
    <Path key={key} d={`M${x} ${y} q${flip ? -26 : 26} -16 ${flip ? -38 : 38} 4 q${flip ? 20 : -20} 14 ${flip ? 38 : -38} -4z`} fill={c.primary} />
  );
  const leaves = [leaf(70, 96, false, 'a'), leaf(70, 80, true, 'b'), leaf(70, 62, false, 'c'), leaf(70, 46, true, 'd')].slice(0, s);
  const top = 108 - s * 16;
  const mouth = mood === 'cheer' ? 'M60 126 q10 12 20 0z' : mood === 'calm' ? 'M62 127 h16' : 'M61 125 q9 8 18 0';
  return (
    <Svg width={size} height={size} viewBox="0 0 140 150" accessibilityLabel="Sprout">
      <Path d={`M70 112 V${top}`} stroke={c.primary} strokeWidth={7} strokeLinecap="round" />
      {leaves}
      <Path d={`M70 ${top} q-14 -18 0 -30 q14 12 0 30z`} fill={c.primary} />
      <Ellipse cx={70} cy={122} rx={34} ry={24} fill={c.sun} />
      <Circle cx={59} cy={117} r={3.4} fill={c.ink} />
      <Circle cx={81} cy={117} r={3.4} fill={c.ink} />
      <Path d={mouth} stroke={c.ink} strokeWidth={3} strokeLinecap="round" fill={mood === 'cheer' ? c.ink : 'none'} />
    </Svg>
  );
}
