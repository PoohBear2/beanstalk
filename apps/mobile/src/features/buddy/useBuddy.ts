import { checkInDays, getSetting, setSetting } from '@beanstalk/db';
import { computeStreak } from '@beanstalk/habits';
import { useCallback, useRef } from 'react';
import { localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';
import type { Mood } from './art';
import { DEFAULT_LOOK, growth, lookKey, moodFor, parseLook, type Growth, type Look } from './buddy';

export interface Buddy {
  /** False until the first read; the default seed shows meanwhile. */
  ready: boolean;
  look: Look;
  growth: Growth;
  mood: Mood;
  /** It has reached a stage its owner has not yet seen. */
  grew: boolean;
  save(patch: Partial<Look>): Promise<void>;
}

/** The active profile's beanstalk: how it looks and how far it has grown. */
export function useBuddy(): Buddy {
  const app = useApp();
  const id = app.active?.id;
  const today = localDay();
  const data = useLive(async (db) => {
    if (id === undefined) return { id, look: DEFAULT_LOOK, days: [] as string[] };
    const [raw, days] = await Promise.all([getSetting(db, lookKey(id)), checkInDays(db, id)]);
    return { id, look: parseLook(raw), days };
  }, [id]);
  // A read for another profile is not this one's beanstalk.
  const mine = data && data.id === id ? data : undefined;
  const look = mine?.look ?? DEFAULT_LOOK;
  const days = (mine?.days ?? []).filter((d) => d <= today);
  const g = growth(days.length);
  const streak = computeStreak(days, today);

  // Writes run one after another, so fast typing cannot save an older name over a newer one.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const { db, touch } = app;
  const save = useCallback((patch: Partial<Look>) => {
    if (id === undefined) return Promise.resolve();
    queue.current = queue.current.then(async () => {
      const now = parseLook(await getSetting(db, lookKey(id)));
      await setSetting(db, lookKey(id), JSON.stringify({ ...now, ...patch }));
      touch();
    }).catch(() => undefined);
    return queue.current;
  }, [db, id, touch]);

  return { ready: !!mine, look, growth: g, mood: moodFor({ checkedInToday: days.includes(today), atRisk: streak.atRisk }), grew: !!mine && g.stage > look.seen, save };
}
