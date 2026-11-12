import { getSetting, listProfiles, setSetting, type Db, type Profile } from '@beanstalk/db';
import { useSQLiteContext } from 'expo-sqlite';
import { isEntitled, storeConfigured } from '@/services/purchases';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type Unit = 'cm' | 'in';
interface AppState {
  ready: boolean;
  profiles: Profile[];
  active: Profile | null;
  unit: Unit;
  characterOn: boolean;
  onboarded: boolean;
  /** Paid, or unlocked in a development preview. */
  unlocked: boolean;
  /** Bumped after every write so screens re-read. */
  version: number;
}
interface AppApi extends AppState {
  db: Db;
  refresh(): Promise<void>;
  touch(): void;
  setActive(id: number): Promise<void>;
  setUnit(u: Unit): Promise<void>;
  setCharacterOn(on: boolean): Promise<void>;
  setOnboarded(): Promise<void>;
  /** Re-checks the store; `preview` marks a development unlock when no store is configured. */
  refreshUnlock(preview?: boolean): Promise<boolean>;
}
const Ctx = createContext<AppApi | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext() as unknown as Db;
  const [s, setS] = useState<AppState>({ ready: false, profiles: [], active: null, unit: 'cm', characterOn: true, onboarded: false, unlocked: false, version: 0 });

  const refresh = useCallback(async () => {
    const [profiles, activeId, unit, character, onboarded, preview] = await Promise.all([
      listProfiles(db), getSetting(db, 'active_profile'), getSetting(db, 'unit'), getSetting(db, 'character'), getSetting(db, 'onboarded'), getSetting(db, 'preview_unlock'),
    ]);
    const paid = await isEntitled().catch(() => false);
    const active = profiles.find((p) => String(p.id) === activeId) ?? profiles[0] ?? null;
    setS((prev) => ({ ready: true, profiles, active, unit: unit === 'in' ? 'in' : 'cm', characterOn: character !== 'off', onboarded: onboarded === '1', unlocked: paid || (!storeConfigured && __DEV__ && preview === '1'), version: prev.version + 1 }));
  }, [db]);

  useEffect(() => { void refresh(); }, [refresh]);

  const api = useMemo<AppApi>(() => ({
    ...s, db, refresh,
    touch: () => setS((prev) => ({ ...prev, version: prev.version + 1 })),
    setActive: async (id) => { await setSetting(db, 'active_profile', String(id)); await refresh(); },
    setUnit: async (u) => { await setSetting(db, 'unit', u); await refresh(); },
    setCharacterOn: async (on) => { await setSetting(db, 'character', on ? 'on' : 'off'); await refresh(); },
    setOnboarded: async () => { await setSetting(db, 'onboarded', '1'); await refresh(); },
    refreshUnlock: async (preview) => {
      if (preview && !storeConfigured && __DEV__) await setSetting(db, 'preview_unlock', '1');
      await refresh();
      return (await isEntitled().catch(() => false)) || (!storeConfigured && __DEV__ && (await getSetting(db, 'preview_unlock')) === '1');
    },
  }), [s, db, refresh]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useApp(): AppApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}

/** Runs an async read now and again after every write. */
export function useLive<T>(read: (db: Db) => Promise<T>, deps: unknown[] = []): T | undefined {
  const { db, version } = useApp();
  const [value, setValue] = useState<T>();
  const latest = useRef(0);
  useEffect(() => {
    const run = ++latest.current;
    void read(db).then((v) => { if (run === latest.current) setValue(v); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, version, ...deps]);
  return value;
}
