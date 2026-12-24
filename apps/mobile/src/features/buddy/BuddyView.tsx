import { View } from 'react-native';
import { Character } from '@/design/Character';
import type { Mood } from './art';
import { useBuddy } from './useBuddy';

/** The active profile's own beanstalk, at the stage it has really reached unless one is given. */
export function BuddyView({ size, maxHeight, stage, mood }: { size?: number; maxHeight?: number; stage?: number; mood?: Mood }) {
  const b = useBuddy();
  // Until the saved look is read, hold the space rather than flash the default bean.
  if (!b.ready) return <View style={{ width: size ?? 140, height: Math.min(size ?? 140, maxHeight ?? Infinity) }} />;
  const at = stage ?? b.growth.stage;
  return <Character size={size} maxHeight={maxHeight} stage={at} mood={mood ?? b.mood} bean={b.look.bean} leaf={b.look.leaf} wear={b.look.wear} label={`${b.look.name}, your beanstalk`} />;
}
