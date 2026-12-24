/**
 * The one decision about where a person may be: there is no free tier, so the app proper exists only
 * with an active entitlement. The root layout builds its navigator from this, so a route that a gate
 * does not allow is not there at all (deep links and notifications included).
 */
export type Gate = 'loading' | 'onboarding' | 'paywall' | 'app';

export interface GateInput { ready: boolean; onboarded: boolean; hasProfile: boolean; entitled: boolean }

export function gateFor(s: GateInput): Gate {
  if (!s.ready) return 'loading';
  if (!s.onboarded || !s.hasProfile) return 'onboarding';
  return s.entitled ? 'app' : 'paywall';
}

/** Every route of the app proper. A new screen file must be added here (gate.test.ts checks the folder). */
export const APP_ROUTES = [
  '(tabs)', 'result', 'measure', 'goal', 'whatif', 'method', 'reminders', 'plan', 'buddy', 'sleep', 'achievements', 'ask',
  'routine/[id]', 'food/log', 'food/barcode', 'food/label', 'food/voice', 'food/review',
] as const;

/**
 * Routes that hold nothing: the redirect, and the short "building" pause, which starts while the quiz
 * is still being saved and always ends at the route the gate picks.
 */
export const OPEN_ROUTES = ['index', 'building'] as const;

/** Whether a root route exists under a gate. Unknown routes never do. */
export function allows(gate: Gate, route: string): boolean {
  if ((OPEN_ROUTES as readonly string[]).includes(route)) return true;
  if (route === 'onboarding') return gate === 'onboarding' || gate === 'app'; // first run, and "Add a child"
  if (route === 'paywall') return gate === 'paywall';
  return gate === 'app' && (APP_ROUTES as readonly string[]).includes(route);
}

/** Where a gate starts. Someone who has just subscribed sees the estimate they were waiting for first. */
export function homeFor(gate: Exclude<Gate, 'loading'>, justEntitled = false): '/onboarding' | '/paywall' | '/result' | '/(tabs)/today' {
  if (gate === 'onboarding') return '/onboarding';
  if (gate === 'paywall') return '/paywall';
  return justEntitled ? '/result' : '/(tabs)/today';
}
