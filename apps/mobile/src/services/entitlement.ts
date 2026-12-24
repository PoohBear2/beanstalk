/**
 * Entitlement with a last-known fallback. The store is the source of truth; its answer is remembered on
 * the phone so that a launch with no connection (or a store that does not answer) keeps a paying
 * person in, and keeps a lapsed one out. Nothing here can grant access by itself: the remembered value
 * is only ever a copy of what the store last said.
 */
export interface EntitlementCache { read(): Promise<string | null>; write(value: string): Promise<void> }

export const ENTITLEMENT_CACHE_KEY = 'entitlement_last_known';
/** How long a launch waits for the store before using the remembered answer. */
export const CHECK_TIMEOUT_MS = 5000;

export interface EntitlementResult { entitled: boolean; source: 'store' | 'cache' }

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('entitlement check timed out')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e as Error); });
  });
}

export async function resolveEntitlement(check: () => Promise<boolean>, cache: EntitlementCache, timeoutMs: number = CHECK_TIMEOUT_MS): Promise<EntitlementResult> {
  try {
    const entitled = await withTimeout(check(), timeoutMs);
    await cache.write(entitled ? '1' : '0').catch(() => undefined);
    return { entitled, source: 'store' };
  } catch {
    const last = await cache.read().catch(() => null);
    return { entitled: last === '1', source: 'cache' };
  }
}
