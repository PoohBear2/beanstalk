import { describe, expect, it } from 'vitest';
import { resolveEntitlement, type EntitlementCache } from './entitlement';

function memory(initial: string | null = null) {
  const c = { value: initial, read: async () => c.value, write: async (v: string) => { c.value = v; } };
  return c satisfies EntitlementCache;
}
const never = () => new Promise<boolean>(() => undefined);

describe('entitlement with a last-known fallback', () => {
  it('takes the store answer and remembers it', async () => {
    const cache = memory();
    expect(await resolveEntitlement(async () => true, cache)).toEqual({ entitled: true, source: 'store' });
    expect(cache.value).toBe('1');
    expect(await resolveEntitlement(async () => false, cache)).toEqual({ entitled: false, source: 'store' });
    expect(cache.value).toBe('0');
  });
  it('uses the remembered answer when the store fails', async () => {
    const fail = () => Promise.reject(new Error('network'));
    expect(await resolveEntitlement(fail, memory('1'))).toEqual({ entitled: true, source: 'cache' });
    expect(await resolveEntitlement(fail, memory('0'))).toEqual({ entitled: false, source: 'cache' });
    expect(await resolveEntitlement(fail, memory())).toEqual({ entitled: false, source: 'cache' });
  });
  it('does not wait for a store that never answers', async () => {
    expect(await resolveEntitlement(never, memory('1'), 10)).toEqual({ entitled: true, source: 'cache' });
    expect(await resolveEntitlement(never, memory(), 10)).toEqual({ entitled: false, source: 'cache' });
  });
  it('a failed check leaves the remembered answer untouched', async () => {
    const cache = memory('1');
    await resolveEntitlement(() => Promise.reject(new Error('network')), cache);
    expect(cache.value).toBe('1');
  });
  it('a broken cache cannot grant access or break the store answer', async () => {
    const broken: EntitlementCache = { read: () => Promise.reject(new Error('db')), write: () => Promise.reject(new Error('db')) };
    expect(await resolveEntitlement(async () => true, broken)).toEqual({ entitled: true, source: 'store' });
    expect(await resolveEntitlement(() => Promise.reject(new Error('network')), broken)).toEqual({ entitled: false, source: 'cache' });
  });
});
