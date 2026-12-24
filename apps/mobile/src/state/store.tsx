import { getSetting, listProfiles, setSetting, type Db, type Profile } from '@beanstalk/db';
import { useSQLiteContext } from 'expo-sqlite';
import { gateFor, type Gate } from '@/features/access/gate';
import { ENTITLEMENT_CACHE_KEY, resolveEntitlement } from '@/services/entitlement';
import { isEntitled, onEntitlementChange, previewAllowed } from '@/services/purchases';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as NativeAppState } from 'react-native';

export type Unit = 'cm' | 'in';
interface AppState {
  ready: boolean;
  profiles: Profile[];
  active: Profile | null;
  unit: Unit;
  characterOn: boolean;
  onboarded: boolean;
  /** An active subscription, or a development preview. Nothing else opens the app. */
  entitled: boolean;
  /** True once the entitlement arrives while the paywall is up, so the estimate is shown first. */
  justEntitled: boolean;
  /** Bumped after every write so screens re-read. */
  version: number;
}
interface AppApi extends AppState {
  db: Db;
  /** Which part of the app exists right now; the root layout builds its routes from it. */
  gate: Gate;
  refresh(): Promise<void>;
  touch(): void;
  setActive(id: number): Promise<void>;
  setUnit(u: Unit): Promise<void>;
  setCharacterOn(on: boolean): Promise<void>;
  setOnboarded(): Promise<void>;
  /** Re-checks the store; `preview` marks a development unlock when no store is configured. */
  refreshEntitlement(preview?: boolean): Promise<boolean>;
  /** The store has just confirmed a purchase or a restore first hand: let the person in now, without asking it again. */
  confirmEntitled(): Promise<void>;
}
const Ctx = createContext<AppApi | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext() as unknown as Db;
  const [s, setS] = useState<AppState>({ ready: false, profiles: [], active: null, unit: 'cm', characterOn: true, onboarded: false, entitled: false, justEntitled: false, version: 0 });
  /** What the store (or, when it cannot be reached, its remembered answer) last said. */
  const paid = useRef(false);

  const load = useCallback(async (checkStore: boolean): Promise<boolean> => {
    const [profiles, activeId, unit, character, onboarded, preview] = await Promise.all([
      listProfiles(db), getSetting(db, 'active_profile'), getSetting(db, 'unit'), getSetting(db, 'character'), getSetting(db, 'onboarded'), getSetting(db, 'preview_unlock'),
    ]);
    if (checkStore) {
      paid.current = (await resolveEntitlement(isEntitled, { read: () => getSetting(db, ENTITLEMENT_CACHE_KEY), write: (v) => setSetting(db, ENTITLEMENT_CACHE_KEY, v) })).entitled;
    }
    const entitled = paid.current || (previewAllowed && preview === '1');
    const active = profiles.find((p) => String(p.id) === activeId) ?? profiles[0] ?? null;
    setS((prev) => ({
      ready: true, profiles, active, unit: unit === 'in' ? 'in' : 'cm', characterOn: character !== 'off', onboarded: onboarded === '1', entitled,
      justEntitled: prev.justEntitled || (prev.ready && prev.onboarded && !prev.entitled && entitled),
      version: prev.version + 1,
    }));
    return entitled;
  }, [db]);
  const refresh = useCallback(async () => { await load(false); }, [load]);

  // The first render waits for the entitlement, so a subscriber never sees the paywall flash by.
  useEffect(() => { void load(true); }, [load]);

  // A lapse or a renewal while the app is in use, and a fresh look each time it comes back to the front.
  useEffect(() => {
    const off = onEntitlementChange((entitled) => {
      paid.current = entitled;
      void setSetting(db, ENTITLEMENT_CACHE_KEY, entitled ? '1' : '0').then(() => load(false));
    });
    const sub = NativeAppState.addEventListener('change', (state) => { if (state === 'active') void load(true); });
    return () => { off(); sub.remove(); };
  }, [db, load]);

  const api = useMemo<AppApi>(() => ({
    ...s, db, refresh,
    gate: gateFor({ ready: s.ready, onboarded: s.onboarded, hasProfile: s.active !== null, entitled: s.entitled }),
    touch: () => setS((prev) => ({ ...prev, version: prev.version + 1 })),
    setActive: async (id) => { await setSetting(db, 'active_profile', String(id)); await refresh(); },
    setUnit: async (u) => { await setSetting(db, 'unit', u); await refresh(); },
    setCharacterOn: async (on) => { await setSetting(db, 'character', on ? 'on' : 'off'); await refresh(); },
    setOnboarded: async () => { await setSetting(db, 'onboarded', '1'); await refresh(); },
    refreshEntitlement: async (preview) => {
      if (preview && previewAllowed) await setSetting(db, 'preview_unlock', '1');
      return load(true);
    },
    confirmEntitled: async () => {
      paid.current = true;
      await setSetting(db, ENTITLEMENT_CACHE_KEY, '1');
      await load(false);
    },
  }), [s, db, refresh, load]);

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
