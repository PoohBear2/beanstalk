import { View } from 'react-native';
import { Label, Text } from '@/design/ui';
import { radius, useColors } from '@/design/theme';
import { formatHeight } from '@/state/units';
import { lineupBars, placeInHundred, type LineupInput } from './lineup';

const NAMES = { mother: 'Mom', father: 'Dad', now: 'Now', adult: 'Adult' } as const;

/** You next to your family: parents, today, and the adult estimate with its range shaded. */
export function Lineup({ unit, self, ...input }: LineupInput & { unit: 'cm' | 'in'; self: boolean }) {
  const c = useColors();
  const bars = lineupBars(input);
  const H = 150;
  return (
    <View testID="lineup" style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: H + 46 }}>
      {bars.map((b) => (
        <View key={b.key} style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontSize: 13, fontWeight: '700' }}>{formatHeight(b.cm, unit)}</Text>
          <View style={{ width: 44, height: H * b.height, borderRadius: radius.s, backgroundColor: b.key === 'adult' ? c.primarySoft : b.key === 'now' ? c.sun : c.line, justifyContent: 'flex-start', overflow: 'hidden' }}>
            {b.rangeFrom !== undefined ? <View style={{ height: H * (b.height - b.rangeFrom), backgroundColor: c.primary }} /> : null}
          </View>
          <Label>{b.key === 'now' && !self ? 'Now' : NAMES[b.key]}</Label>
        </View>
      ))}
    </View>
  );
}

/** A hundred children the same age in ten rows of ten, shortest first, with this one lit. */
export function HundredDots({ percentile }: { percentile: number }) {
  const c = useColors();
  const place = placeInHundred(percentile);
  return (
    <View testID="hundred-dots" accessibilityLabel={`Number ${place} of 100 by height`} style={{ alignSelf: 'center', width: 10 * 16 + 9 * 6, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {Array.from({ length: 100 }, (_, i) => (
        <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i + 1 === place ? c.notice : i + 1 < place ? c.primary : c.line, transform: [{ scale: i + 1 === place ? 1.25 : 1 }] }} />
      ))}
    </View>
  );
}
