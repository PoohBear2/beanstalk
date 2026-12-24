import Svg, { Circle, Path } from 'react-native-svg';

/** Tab icons drawn in one hand: 2.4 pt round strokes on a 28 pt grid, filled softly when the tab is open. */
type P = { color: string; focused: boolean };
const S = 28;
const base = (color: string) => ({ fill: 'none', stroke: color, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export function TodayIcon({ color, focused }: P) {
  return (
    <Svg width={S} height={S} viewBox="0 0 28 28">
      <Circle cx={14} cy={14} r={5.2} {...base(color)} fill={focused ? color : 'none'} fillOpacity={0.25} />
      <Path d="M14 3.5v2.6M14 21.9v2.6M3.5 14h2.6M21.9 14h2.6M6.6 6.6l1.8 1.8M19.6 19.6l1.8 1.8M6.6 21.4l1.8-1.8M19.6 8.4l1.8-1.8" {...base(color)} />
    </Svg>
  );
}
export function GrowthIcon({ color, focused }: P) {
  return (
    <Svg width={S} height={S} viewBox="0 0 28 28">
      <Path d="M14 24V12.5" {...base(color)} />
      <Path d="M14 13c0-4.2 2.9-7.2 7.6-7.4.2 4.7-2.8 7.6-7.6 7.4Z" {...base(color)} fill={focused ? color : 'none'} fillOpacity={0.25} />
      <Path d="M14 18c0-3-2.2-5.2-5.8-5.4-.2 3.5 2.200 5.600 5.800 5.400Z" {...base(color)} fill={focused ? color : 'none'} fillOpacity={0.25} />
      <Path d="M8.500 24h11" {...base(color)} />
    </Svg>
  );
}
export function FoodIcon({ color, focused }: P) {
  return (
    <Svg width={S} height={S} viewBox="0 0 28 28">
      <Path d="M14 9.200c-2.200-1.700-6.600-1.300-7.800 3-1.100 4.200 1.400 10.300 5.100 10.800 1.100.1 1.800-.5 2.700-.5s1.600.6 2.700.5c3.700-.5 6.200-6.600 5.100-10.800-1.200-4.300-5.600-4.700-7.800-3Z" {...base(color)} fill={focused ? color : 'none'} fillOpacity={0.25} />
      <Path d="M14 9c.2-2.300 1.300-3.900 3.300-4.700" {...base(color)} />
    </Svg>
  );
}
export function MeIcon({ color, focused }: P) {
  return (
    <Svg width={S} height={S} viewBox="0 0 28 28">
      <Circle cx={14} cy={14} r={10} {...base(color)} fill={focused ? color : 'none'} fillOpacity={0.25} />
      <Circle cx={10.600} cy={12} r={1.100} fill={color} />
      <Circle cx={17.400} cy={12} r={1.100} fill={color} />
      <Path d="M10 16.600c1.100 1.500 2.400 2.200 4 2.200s2.900-.7 4-2.200" {...base(color)} />
    </Svg>
  );
}
export function InsightsIcon({ color, focused }: P) {
  return (
    <Svg width={S} height={S} viewBox="0 0 28 28">
      <Path d="M5 23.500h18" {...base(color)} />
      <Path d="M7.500 23v-6.500h3.400V23ZM12.300 23V9.500h3.400V23ZM17.100 23v-10h3.400v10Z" {...base(color)} fill={focused ? color : 'none'} fillOpacity={0.25} />
    </Svg>
  );
}
