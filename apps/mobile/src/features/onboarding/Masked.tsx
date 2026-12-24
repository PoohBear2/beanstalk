import { View } from 'react-native';
import { Text } from '@/design/ui';
import { radius, useColors } from '@/design/theme';

/** The shape of a height range with the digits covered, for the paywall. Shows nothing real. */
export function MaskedRange({ unit }: { unit: 'cm' | 'in' }) {
  const c = useColors();
  const block = (w: number) => <View style={{ width: w, height: 38, borderRadius: radius.s, backgroundColor: c.primary, opacity: 0.35 }} />;
  return (
    <View testID="masked-range" accessibilityLabel="Shown with a subscription" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {block(84)}<Text style={{ fontSize: 32, fontWeight: '800' }}>–</Text>{block(84)}
      <Text style={{ fontSize: 26, fontWeight: '800' }}>{unit === 'cm' ? 'cm' : ''}</Text>
    </View>
  );
}
