import { Character } from '@/design/Character';
import type { Mood } from './art';
import { useBuddy } from './useBuddy';

/** The active profile's own beanstalk, at the stage it has really reached unless one is given. */
export function BuddyView({ size, maxHeight, stage, mood }: { size?: number; maxHeight?: number; stage?: number; mood?: Mood }) {
  const b = useBuddy();
  const at = stage ?? b.growth.stage;
  return <Character size={size} maxHeight={maxHeight} stage={at} mood={mood ?? b.mood} bean={b.look.bean} leaf={b.look.leaf} wear={b.look.wear} label={`${b.look.name}, your beanstalk`} />;
}
