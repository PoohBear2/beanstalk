import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Label } from '@/design/ui';
import { radius, useColors } from '@/design/theme';

/** The estimate closing in as answers arrive. Shows no numbers. */
export function RangeBar({ left }: { left: number }) {
  const c = useColors();
  const w = useSharedValue(left);
  useEffect(() => { w.value = withSpring(left, { damping: 16 }); }, [left, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ gap: 6 }} accessibilityLabel={`Estimate ${Math.round((1 - left) * 100)} percent narrowed`}>
      <Label>Your estimate is narrowing</Label>
      <View style={{ height: 14, borderRadius: radius.pill, backgroundColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ height: 14, borderRadius: radius.pill, backgroundColor: c.primary }, style]} />
      </View>
    </View>
  );
}
