import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { resolveEntitlement, type EntitlementCache } from '@/services/entitlement';
import { allows, APP_ROUTES, gateFor, homeFor, OPEN_ROUTES } from './gate';

const appDir = fileURLToPath(new URL('../../app', import.meta.url));
const srcDir = fileURLToPath(new URL('../..', import.meta.url));

/** Root route names as expo-router sees them: "(tabs)", "food/log", "routine/[id]". */
function rootRoutes(dir = appDir, prefix = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (readdirSync(path).includes('_layout.tsx')) out.push(prefix + name); // a nested navigator is one route here
      else out.push(...rootRoutes(path, `${prefix}${name}/`));
    } else if (name.endsWith('.tsx') && name !== '_layout.tsx') out.push(prefix + name.replace(/\.tsx$/, ''));
  }
  return out;
}
function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sources(path, out);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

describe('the gate', () => {
  it('waits for the entitlement before showing anything', () => {
    expect(gateFor({ ready: false, onboarded: true, hasProfile: true, entitled: false })).toBe('loading');
    expect(gateFor({ ready: false, onboarded: true, hasProfile: true, entitled: true })).toBe('loading');
  });
  it('sends a new person to the quiz, whatever the store says', () => {
    expect(gateFor({ ready: true, onboarded: false, hasProfile: false, entitled: false })).toBe('onboarding');
    expect(gateFor({ ready: true, onboarded: false, hasProfile: false, entitled: true })).toBe('onboarding');
    expect(gateFor({ ready: true, onboarded: true, hasProfile: false, entitled: true })).toBe('onboarding'); // last profile deleted
  });
  it('holds everyone without an entitlement at the paywall, existing installs included', () => {
    expect(gateFor({ ready: true, onboarded: true, hasProfile: true, entitled: false })).toBe('paywall');
  });
  it('opens the app only with an entitlement', () => {
    expect(gateFor({ ready: true, onboarded: true, hasProfile: true, entitled: true })).toBe('app');
  });
  it('returns a lapsed subscriber to the paywall and lets them back in on renewal', () => {
    const at = (entitled: boolean) => gateFor({ ready: true, onboarded: true, hasProfile: true, entitled });
    expect([at(true), at(false), at(true)]).toEqual(['app', 'paywall', 'app']);
  });
});

describe('routes under each gate', () => {
  it('every screen file is classified, so a new one cannot sit outside the gate', () => {
    const known = [...OPEN_ROUTES, 'onboarding', 'paywall', ...APP_ROUTES].sort();
    expect(rootRoutes().sort()).toEqual(known);
  });
  it('no app route exists before the entitlement', () => {
    for (const route of APP_ROUTES) {
      expect(allows('loading', route)).toBe(false);
      expect(allows('onboarding', route)).toBe(false);
      expect(allows('paywall', route)).toBe(false);
      expect(allows('app', route)).toBe(true);
    }
    expect(allows('app', 'not-a-route')).toBe(false);
  });
  it('the paywall cannot be skipped back to the quiz, and is gone once subscribed', () => {
    expect(allows('paywall', 'paywall')).toBe(true);
    expect(allows('paywall', 'onboarding')).toBe(false);
    expect(allows('app', 'paywall')).toBe(false);
    expect(allows('onboarding', 'paywall')).toBe(false);
    expect(allows('onboarding', 'onboarding')).toBe(true);
    expect(allows('app', 'onboarding')).toBe(true); // "Add a child"
  });
  it('starts each gate at the right screen', () => {
    expect(homeFor('onboarding')).toBe('/onboarding');
    expect(homeFor('paywall')).toBe('/paywall');
    expect(homeFor('app')).toBe('/(tabs)/today');
    expect(homeFor('app', true)).toBe('/result'); // straight to the estimate after subscribing
  });
});

describe('a launch, end to end', () => {
  const memory = (initial: string | null = null): EntitlementCache & { value: string | null } => {
    const c = { value: initial, read: async () => c.value, write: async (v: string) => { c.value = v; } };
    return c;
  };
  const launch = async (onboarded: boolean, check: () => Promise<boolean>, cache: EntitlementCache) =>
    gateFor({ ready: true, onboarded, hasProfile: onboarded, entitled: (await resolveEntitlement(check, cache, 20)).entitled });
  const offline = () => Promise.reject(new Error('offline'));

  it('subscriber online, then offline, then lapsed', async () => {
    const cache = memory();
    expect(await launch(true, async () => true, cache)).toBe('app');
    expect(await launch(true, offline, cache)).toBe('app'); // not locked out with no connection
    expect(await launch(true, async () => false, cache)).toBe('paywall'); // the store says it ended
    expect(await launch(true, offline, cache)).toBe('paywall'); // and offline does not bring it back
  });
  it('never opens offline for someone the store has not confirmed', async () => {
    expect(await launch(true, offline, memory())).toBe('paywall');
    expect(await launch(false, offline, memory('1'))).toBe('onboarding');
  });
});

describe('no free tier left in the code', () => {
  const files = sources(srcDir);
  it('the paywall has no way out but buying or restoring', () => {
    const paywall = readFileSync(join(appDir, 'paywall.tsx'), 'utf8');
    expect(paywall).not.toMatch(/close-paywall|Not now|Maybe later|Skip|router\.(back|push|replace|navigate|dismiss)|\(tabs\)/);
    for (const id of ['restore', 'terms', 'privacy', 'buy']) expect(paywall).toContain(`testID="${id}"`);
    const layout = readFileSync(join(appDir, '_layout.tsx'), 'utf8');
    expect(layout).toMatch(/name="paywall" options=\{\{ gestureEnabled: false/);
  });
  it('nothing pushes the paywall or checks a per-feature unlock', () => {
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toMatch(/push\(['"]\/paywall|href=["']\/paywall|\.unlocked\b|refreshUnlock/);
    }
  });
  it('only the store and the gate read the entitlement: no screen decides access for itself', () => {
    const readers = files.filter((f) => /\b(app|s)\.entitled\b|\{[^}]*\bentitled\b[^}]*\} = useApp\(\)/.test(readFileSync(f, 'utf8'))).map((f) => f.replace(srcDir, ''));
    expect(readers.sort()).toEqual(['features/access/gate.ts', 'state/store.tsx']);
  });
  it('the preview unlock needs a development or demo build with no store attached', () => {
    const purchases = readFileSync(join(srcDir, 'services/purchases.ts'), 'utf8');
    expect(purchases).toContain("export const previewAllowed = !storeConfigured && (__DEV__ || process.env.EXPO_PUBLIC_DEMO === '1');");
    const store = readFileSync(join(srcDir, 'state/store.tsx'), 'utf8');
    expect(store).toContain("const entitled = paid.current || (previewAllowed && preview === '1');");
  });
});
