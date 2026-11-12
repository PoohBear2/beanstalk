import { getParentHeights, listMeasurements } from '@beanstalk/db';
import { localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';
import { growthView, type GrowthView } from './profileInput';

/** Growth view of the active profile, re-read after every write. Undefined while loading. */
export function useGrowth(): GrowthView | undefined {
  const { active } = useApp();
  return useLive(async (db) => {
    if (!active) return { input: null, prediction: null, velocity: null, flags: [], points: [] } satisfies GrowthView;
    const [parents, measurements] = await Promise.all([getParentHeights(db, active.id), listMeasurements(db, active.id)]);
    return growthView(active, parents, measurements, localDay());
  }, [active?.id, active?.puberty, active?.menarcheDate, active?.dob, active?.sex]);
}
